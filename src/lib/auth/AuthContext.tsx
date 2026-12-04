import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch, ApiError } from "../api/client";
import { authUserWithTokenSchema, loginInputSchema, registerInputSchema, type LoginInput, type RegisterInput } from "../api/schemas";
import { clearToken, getToken, setToken } from "./tokenStorage";
import { updateProfile, logoutOnServer, deleteAccount as deleteAccountApi } from "../api/auth";
import { withMinDelay } from "../withMinDelay";

type AuthUser = {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
};

type AuthContextValue = {
    user: AuthUser | null;
    isLoading: boolean;
    /** True when the startup session check failed for a reason other than 401 (offline, timeout, server error). */
    startupError: boolean;
    retrySession: () => Promise<void>;
    login: (input: LoginInput) => Promise<void>;
    register: (input: RegisterInput) => Promise<void>;
    logout: () => Promise<void>;
    deleteAccount: (password: string) => Promise<void>;
    updateUserName: (name: string) => Promise<void>;
    refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Checks the saved token with the API. A 401 means the session is over (the token is cleared);
 * any other failure (offline, timeout, server error) keeps the token and reports `failed` so the user can retry.
 */
async function checkSession(): Promise<{ user: AuthUser | null; failed: boolean }> {
    const token = await getToken();
    if (!token) {
        return { user: null, failed: false };
    }

    try {
        return { user: await apiFetch<AuthUser>("/auth/me"), failed: false };
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            await clearToken();
            return { user: null, failed: false };
        }
        return { user: null, failed: true };
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [startupError, setStartupError] = useState(false);

    useEffect(() => {
        checkSession().then((result) => {
            setUser(result.user);
            setStartupError(result.failed);
            setIsLoading(false);
        });
    }, []);

    // "Try again" on the startup error screen: show the loading screen and check again.
    async function retrySession() {
        setStartupError(false);
        setIsLoading(true);
        const result = await checkSession();
        setUser(result.user);
        setStartupError(result.failed);
        setIsLoading(false);
    }

    async function login(input: LoginInput) {
        const parsed = loginInputSchema.parse(input);
        const result = await withMinDelay(
            apiFetch<unknown>("/auth/login", {
                method: "POST",
                body: parsed,
                isMobileAuthCall: true,
            }),
        );
        const authUser = authUserWithTokenSchema.parse(result);

        if (!authUser.token) {
            throw new Error("Login response did not include a token");
        }

        await setToken(authUser.token);
        setUser({ id: authUser.id, name: authUser.name, email: authUser.email, emailVerified: authUser.emailVerified });
    }

    async function register(input: RegisterInput) {
        const parsed = registerInputSchema.parse(input);
        const result = await withMinDelay(
            apiFetch<unknown>("/auth/register", {
                method: "POST",
                body: parsed,
                isMobileAuthCall: true,
            }),
        );
        const authUser = authUserWithTokenSchema.parse(result);

        if (!authUser.token) {
            throw new Error("Register response did not include a token");
        }

        await setToken(authUser.token);
        setUser({ id: authUser.id, name: authUser.name, email: authUser.email, emailVerified: authUser.emailVerified });
    }

    async function logout() {
        try {
            await logoutOnServer();
        } catch {
            // Best-effort — clearing the local token is what actually matters for mobile.
        }
        await clearToken();
        setUser(null);
    }

    async function deleteAccount(password: string) {
        await deleteAccountApi({ password });
        await clearToken();
        setUser(null);
    }

    async function updateUserName(name: string) {
        const updated = await updateProfile({ name });
        setUser(updated);
    }

    async function refreshUser() {
        try {
            const me = await apiFetch<AuthUser>("/auth/me");
            setUser(me);
        } catch (error) {
            // 401: the token is no longer accepted (e.g. the account was deleted), so end the session locally,
            // same as restoreSession does at startup. Other errors (offline, server down) are ignored.
            if (error instanceof ApiError && error.status === 401) {
                await clearToken();
                setUser(null);
            }
        }
    }

    return <AuthContext.Provider value={{ user, isLoading, startupError, retrySession, login, register, logout, deleteAccount, updateUserName, refreshUser }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
