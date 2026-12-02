import { createAuthClient } from "better-auth/react";
import { authBasePath } from "./auth-config";

export const authClient = createAuthClient({ basePath: authBasePath });
