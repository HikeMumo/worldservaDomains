(() => {
  "use strict";
  const config = window.WORLDSERVA_AUTH_CONFIG || {};
  const status = document.getElementById("status");
  const form = document.getElementById("authForm");
  const submit = document.getElementById("submitButton");
  const loginTab = document.getElementById("loginTab");
  const signupTab = document.getElementById("signupTab");
  const nameField = document.getElementById("nameField");
  const termsField = document.getElementById("termsField");
  const passwordInput = document.getElementById("password");
  const passwordToggle = document.getElementById("passwordToggle");
  const forgotRow = document.getElementById("forgotRow");
  const forgotPassword = document.getElementById("forgotPassword");
  const heading = document.getElementById("authHeading");
  const intro = document.getElementById("intro");
  let mode = "login";
  let client;

  const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("error", isError);
  };
  const setMode = next => {
    mode = next;
    const signup = mode === "signup";
    loginTab.setAttribute("aria-selected", String(!signup));
    signupTab.setAttribute("aria-selected", String(signup));
    nameField.hidden = !signup;
    termsField.hidden = !signup;
    forgotRow.hidden = signup;
    document.getElementById("displayName").required = signup;
    document.getElementById("termsAccepted").required = signup;
    passwordInput.autocomplete = signup ? "new-password" : "current-password";
    heading.textContent = signup ? "Create your account" : "Welcome back";
    intro.textContent = signup
      ? "Create your WORLDSERVA Domains account."
      : "Sign in to your WORLDSERVA account.";
    submit.textContent = signup ? "Create account" : "Sign in";
    setStatus("");
  };

  if (!window.supabase || !config.url || !config.publishableKey) {
    setStatus("Account access is temporarily unavailable. Please try again later.", true);
    submit.disabled = true;
    return;
  }

  client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  passwordToggle.addEventListener("click", () => {
    const reveal = passwordInput.type === "password";
    passwordInput.type = reveal ? "text" : "password";
    document.getElementById("eyeOpen").hidden = reveal;
    document.getElementById("eyeClosed").hidden = !reveal;
    passwordToggle.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    passwordToggle.setAttribute("aria-pressed", String(reveal));
  });
  forgotPassword.addEventListener("click", async event => {
    event.preventDefault();
    const email = document.getElementById("email").value.trim().toLowerCase();
    if (!email) {
      setStatus("Enter your email address first, then choose Forgot password.", true);
      document.getElementById("email").focus();
      return;
    }
    setStatus("Sending password recovery instructions…");
    try {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: new URL("/auth.html?reset=1", location.origin).href
      });
      if (error) throw error;
      setStatus("If an account uses that email address, password recovery instructions will be sent. Check your inbox.");
    } catch (error) {
      setStatus(error?.message || "Unable to send recovery instructions. Please try again.", true);
    }
  });
  loginTab.addEventListener("click", () => setMode("login"));
  signupTab.addEventListener("click", () => setMode("signup"));
  if (new URLSearchParams(location.search).get("mode") === "signup") setMode("signup");

  form.addEventListener("submit", async event => {
    event.preventDefault();
    setStatus("");
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = passwordInput.value;
    const displayName = document.getElementById("displayName").value.trim();

    if (!email || !password) {
      setStatus("Enter your email address and password.", true);
      return;
    }
    if (password.length < 10) {
      setStatus("Use a password with at least 10 characters.", true);
      return;
    }
    if (mode === "signup" && !displayName) {
      setStatus("Enter your full name.", true);
      return;
    }
    if (mode === "signup" && !document.getElementById("termsAccepted").checked) {
      setStatus("Please agree to the Terms and acknowledge the Privacy Notice to continue.", true);
      return;
    }

    submit.disabled = true;
    submit.textContent = mode === "signup" ? "Creating account…" : "Signing in…";
    try {
      if (mode === "signup") {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName },
            emailRedirectTo: new URL("/auth.html?confirmed=1", location.origin).href
          }
        });
        if (error) throw error;
        if (!data.session) {
          setStatus("If this is a new account, check your inbox for the confirmation email. If you already have an account, sign in or use Forgot password.");
          form.reset();
          return;
        }
        setStatus("Account created. Opening WORLDSERVA Domains…");
        location.replace("/account.html");
        return;
      }

      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.session) throw new Error("Sign-in could not be completed. Confirm your email address and try again.");

      const { data: verified, error: verifyError } = await client.auth.getUser();
      if (verifyError || !verified.user) throw new Error("We could not verify your account session. Please sign in again.");

      setStatus("Signed in successfully. Opening WORLDSERVA Domains…");
      location.replace("/account.html");
    } catch (error) {
      setStatus(error?.message || "Unable to complete account access. Please try again.", true);
    } finally {
      submit.disabled = false;
      submit.textContent = mode === "signup" ? "Create account" : "Sign in";
    }
  });

  client.auth.getSession().then(async ({ data, error }) => {
    if (error || !data.session) return;
    const { data: verified, error: verifyError } = await client.auth.getUser();
    if (!verifyError && verified.user) location.replace("/account.html");
  });
})();