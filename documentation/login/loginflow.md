
sequenceDiagram
    actor User
    participant UI as Login page
    participant Supabase as Supabase Auth
    participant Google
    participant Callback as /auth/callback
    participant Backend as Inventory backend
    participant Dashboard as Protected dashboard

    User->>UI: Click "Continue with Google"
    UI->>Supabase: Start Google OAuth
    Supabase->>Google: Redirect for authentication
    Google-->>Supabase: Complete authentication
    Supabase-->>Callback: Redirect with authorization code

    alt OAuth provider returns an error
        Callback-->>UI: Redirect to /login?error=cancelled or oauth
    else No authorization code
        Callback-->>UI: Redirect to /login?error=session
    else Authorization code received
        Callback->>Supabase: Exchange code for session
        Supabase-->>Callback: Session and access token

        alt Session exchange fails or user/session is missing
            Callback->>Supabase: Sign out locally
            Callback-->>UI: Redirect to /login?error=session or oauth
        else Session and user are valid
            Callback->>Backend: POST /login with access token
            Backend-->>Callback: Profile (email, display_name, avatar_url)

            alt Backend rejects access (401 or 403)
                Callback->>Supabase: Sign out locally
                Callback-->>UI: Redirect to /login with auth error
            else Backend unavailable, misconfigured, or rejects response
                Callback-->>UI: Redirect to /login with backend error
            else Backend authorizes user
                Callback-->>Dashboard: Redirect to /dashboard
                Dashboard->>Supabase: Validate current user and session
                Dashboard->>Backend: POST /login with access token
                Backend-->>Dashboard: Profile data
                Dashboard-->>User: Render dashboard with name and avatar
            end
        end
    end
