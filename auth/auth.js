(() => {
  "use strict";
  const config = window.WORLDSERVA_AUTH_CONFIG || {};
  const $ = id => document.getElementById(id);
  const status = $("status"), form = $("authForm"), submit = $("submitButton");
  const loginTab = $("loginTab"), signupTab = $("signupTab");
  const nameField = $("nameField"), termsField = $("termsField");
  const confirmPasswordField = $("confirmPasswordField");
  const passwordField = $("passwordField");
  const otpField = $("otpField"), otpInput = $("otp");
  const resendRow = $("resendRow"), countdown = $("countdown"), resend = $("resendOtp");
  const heading = $("authHeading"), intro = $("intro");
  let mode = "login", client, codeSent = false, suppressAutoRedirect = false, expiresAt = 0, timer = null, resetStep = "email", resetEmail = "";

  const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("error", isError);
  };
  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };
  const resetCode = () => {
    stopTimer(); codeSent = false; expiresAt = 0;
    localStorage.removeItem("wsDomainsPendingOtp");
    otpField.hidden = true; resendRow.hidden = true; resend.hidden = true;
    otpInput.required = false; otpInput.value = ""; otpInput.disabled = false;
    $("email").readOnly = false; resend.disabled = true;
  };
  const updateCountdown = () => {
    const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
    const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
    const ss = String(remaining % 60).padStart(2, "0");
    countdown.textContent = remaining ? "Your OTP expires in " + mm + ":" + ss : "Your OTP has expired.";
    if (!remaining) {
      stopTimer(); resend.hidden = false; resend.disabled = false;
      otpInput.disabled = true; submit.disabled = true;
      setStatus("Your OTP has expired. Select Resend OTP to receive a new code.", true);
    }
  };
  const startTimer = (savedExpiry = 0) => {
    stopTimer(); expiresAt = savedExpiry > Date.now() ? savedExpiry : Date.now() + 120000;
    resend.disabled = true; resend.hidden = true; otpInput.disabled = false;
    submit.disabled = false; updateCountdown();
    timer = setInterval(updateCountdown, 250);
  };
  const showExistingAccount = email => {
    setMode("login");
    $("email").value = email;
    submit.disabled = false;
    setStatus("This account already exists. Please try signing in instead.", true);
    const link = document.createElement("a");
    link.href = "#";
    link.textContent = "Sign in";
    link.addEventListener("click", event => {
      event.preventDefault();
      $("password").focus();
    });
    status.append(" ");
    status.append(link);
  };

  const setMode = next => {
    mode = next; resetCode(); form.reset();
    const signup = mode === "signup", reset = mode === "reset";
    loginTab.setAttribute("aria-selected", String(mode === "login"));
    signupTab.setAttribute("aria-selected", String(signup));
    // Move the active underline with the selected tab, matching aria state.
    loginTab.classList.toggle("active", mode === "login");
    signupTab.classList.toggle("active", signup);
    $("tabs").hidden = reset;
    $("forgotRow").hidden = signup || reset;
    document.querySelector("label[for=email]").hidden = false;
    $("email").hidden = false; $("email").required = !reset || resetStep === "email";
    $("email").readOnly = reset && resetStep !== "email";
    otpField.hidden = !(reset && resetStep === "otp");
    otpInput.required = reset && resetStep === "otp";
    passwordField.hidden = reset && resetStep !== "password";
    nameField.hidden = !signup; termsField.hidden = !signup;
    confirmPasswordField.hidden = reset ? resetStep !== "password" : !signup;
    $("displayName").required = signup;
    $("termsAccepted").required = signup;
    $("password").autocomplete = signup || reset ? "new-password" : "current-password";
    $("password").required = signup || (reset && resetStep === "password");
    $("confirmPassword").required = signup || (reset && resetStep === "password");
    heading.textContent = signup ? "Create your account" : reset ? "Reset your password" : "Welcome back";
    intro.textContent = signup
      ? "Enter your details and create a password. We will then email you an OTP to verify your account."
      : reset ? (resetStep === "email" ? "Enter the email address you registered with." : resetStep === "otp" ? "Enter the eight-digit code sent to your email." : "Create and confirm your new password.")
      : "Sign in using your email address and password.";
    submit.textContent = signup ? "Create Account" : reset ? (resetStep === "email" ? "Next" : resetStep === "otp" ? "Verify" : "Finish") : "Sign In";
    setStatus("");
  };

  if (!window.supabase || !config.url || !config.publishableKey) {
    setStatus("Account access is temporarily unavailable. Please try again later.", true);
    submit.disabled = true; return;
  }
  client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  document.querySelectorAll("[data-toggle]").forEach(button => {
    button.addEventListener("click", () => {
      const input = $(button.dataset.toggle);
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      button.setAttribute("aria-pressed", String(reveal));
      button.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      button.innerHTML = reveal
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1 0 2-.2 2.9-.5"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    });
  });

  // Accept OTP autofill and clipboard paste, keeping only the eight numeric digits.
  const OTP_SESSION_KEY = "wsDomainsOtpDraft";
  otpInput.addEventListener("input", () => {
    const digits = otpInput.value.replace(/\D/g, "").slice(0, 8);
    if (otpInput.value !== digits) otpInput.value = digits;
    try {
      if (digits.length === 8) sessionStorage.setItem(OTP_SESSION_KEY, digits);
      else sessionStorage.removeItem(OTP_SESSION_KEY);
    } catch (_) {}
  });
  otpInput.addEventListener("paste", event => {
    const pasted = (event.clipboardData || window.clipboardData)?.getData("text") || "";
    const digits = pasted.replace(/\D/g, "").slice(0, 8);
    if (digits.length) {
      event.preventDefault();
      otpInput.value = digits;
      otpInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });

  loginTab.addEventListener("click", () => setMode("login"));
  signupTab.addEventListener("click", () => setMode("signup"));
  $("forgotPassword").addEventListener("click", event => {
    event.preventDefault();
    resetStep = "email"; resetEmail = "";
    setMode("reset");
    $("email").value = "";
    submit.textContent = "Next";
    $("email").focus();
  });
  // Initialize the form in the actual sign-in state; the static HTML fallback
  // button text previously said "Send OTP" even though sign-in is the default.
  setMode("login");
  const requestedMode = new URLSearchParams(location.search).get("mode");
  if (requestedMode === "signup") setMode("signup");
  if (requestedMode === "reset") { resetStep = "password"; setMode("reset"); }

  // Keep the OTP entry screen when Android suspends/reloads this tab while
  // the user switches to their email app to copy the code. Never store passwords.
  try {
    const pending = JSON.parse(localStorage.getItem("wsDomainsPendingOtp") || "null");
    if (pending && pending.email && Number(pending.expiresAt) > Date.now()) {
      setMode("signup");
      codeSent = true;
      expiresAt = Number(pending.expiresAt);
      // setMode() clears the pending record; restore it so a later tab reload
      // can recover the OTP screen too.
      localStorage.setItem("wsDomainsPendingOtp", JSON.stringify({ email: pending.email, expiresAt }));
      $("email").value = pending.email;
      $("email").readOnly = true;
      otpField.hidden = false;
      resendRow.hidden = false;
      resend.hidden = true;
      otpInput.required = true;
      try {
        const savedOtp = sessionStorage.getItem(OTP_SESSION_KEY) || "";
        if (/^\d{8}$/.test(savedOtp)) otpInput.value = savedOtp;
      } catch (_) {}
      submit.textContent = "Verify OTP";
      startTimer(expiresAt);
      setStatus("Your verification code was sent to " + pending.email + ". Enter it here.");
    } else if (pending) {
      localStorage.removeItem("wsDomainsPendingOtp");
    }
  } catch (_) {
    localStorage.removeItem("wsDomainsPendingOtp");
  }

  // A recovery link establishes a session and emits PASSWORD_RECOVERY.
  // Switch to the password-update form rather than redirecting the user away.
  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      setMode("reset");
      setStatus("Recovery link verified. Choose a new password below.");
    }
  });

  const sendSignupOtp = async () => {
    const email = $("email").value.trim().toLowerCase();
    const name = $("displayName").value.trim();
    const password = $("password").value;
    const confirmation = $("confirmPassword").value;
    if (!email || !$("email").checkValidity()) throw new Error("Enter a valid email address.");
    if (!name) throw new Error("Enter your full name.");
    if (password.length < 8) throw new Error("Your password must be at least 8 characters.");
    if (password !== confirmation) throw new Error("The passwords do not match.");
    if (!$("termsAccepted").checked) throw new Error("Please agree to the Terms and acknowledge the Privacy Notice.");

    submit.disabled = true; submit.textContent = "Creating account…";
    setStatus("Creating your account and sending an OTP to " + email + "…");
    const { data, error } = await client.auth.signUp({
      email, password,
      options: { data: { display_name: name }, emailRedirectTo: location.origin + "/auth.html" }
    });
    if (error) throw error;
    // Supabase intentionally returns a user with no identities for an already
    // registered address. It does not send another signup OTP in that case.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      showExistingAccount(email);
      return;
    }
    if (data.session) {
      await client.auth.signOut();
    }
    codeSent = true; $("email").readOnly = true;
    otpField.hidden = false; resendRow.hidden = false; resend.hidden = true;
    otpInput.required = true; otpInput.focus();
    localStorage.setItem("wsDomainsPendingOtp", JSON.stringify({ email, expiresAt: Date.now() + 120000 }));
    startTimer(); submit.textContent = "Verify OTP";
    setStatus("An OTP has been sent to " + email + ". Enter it within the 2-minute countdown.");
  };

  const signIn = async () => {
    const email = $("email").value.trim().toLowerCase();
    const password = $("password").value;
    if (!email || !$("email").checkValidity()) throw new Error("Enter a valid email address.");
    if (!password) throw new Error("Enter your password.");
    submit.disabled = true; submit.textContent = "Signing in…";
    setStatus("Signing in securely…");
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.user || !data.session) throw new Error("Sign-in could not be completed. Please try again.");
    const { data: verified, error: verifyError } = await client.auth.getUser();
    if (verifyError || !verified.user) throw new Error("We could not verify your account session.");
    setStatus("Signed in successfully. Opening WORLDSERVA Domains…");
    location.replace("/account.html");
  };

  const verifySignupOtp = async () => {
    if (Date.now() >= expiresAt) {
      otpInput.disabled = true; submit.disabled = true; resend.hidden = false; resend.disabled = false;
      throw new Error("Your OTP has expired. Select Resend OTP to receive a new code.");
    }
    const token = otpInput.value.trim();
    if (!/^\d{6}$/.test(token)) throw new Error("Enter the eight-digit OTP sent to your email.");
    submit.disabled = true; submit.textContent = "Verifying…";
    setStatus("Verifying your email code…");
    const email = $("email").value.trim().toLowerCase();
    const { data, error } = await client.auth.verifyOtp({ email, token, type: "signup" });
    if (error) throw error;
    if (!data.user) throw new Error("We could not confirm your account. Please request a new OTP.");
    await client.auth.signOut();
    stopTimer();
    localStorage.removeItem("wsDomainsPendingOtp");
    setMode("login");
    $("email").value = email;
    setStatus("Account has been created successfully. You can now sign in with your email and password.");
    submit.textContent = "Sign In";
  };

  form.addEventListener("submit", async event => {
    event.preventDefault(); setStatus("");
    try {
      if (mode === "login") await signIn();
      else if (mode === "reset" && resetStep === "email") {
        const email = $("email").value.trim().toLowerCase();
        if (!email || !$("email").checkValidity()) throw new Error("Enter a valid registered email address.");
        submit.disabled = true; submit.textContent = "Sending OTP…";
        setStatus("Sending a verification code to " + email + "…");
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/auth.html?mode=reset" });
        if (error) throw error;
        resetEmail = email; resetStep = "otp"; setMode("reset");
        $("email").value = email; $("email").readOnly = true;
        otpField.hidden = false; otpInput.required = true; otpInput.focus();
        submit.textContent = "Verify";
        setStatus("An OTP has been sent to " + email + ". Enter the eight-digit code.");
      } else if (mode === "reset" && resetStep === "otp") {
        const token = otpInput.value.trim();
        if (!/^\d{8}$/.test(token)) throw new Error("Enter the eight-digit OTP sent to your email.");
        submit.disabled = true; submit.textContent = "Verifying…";
        const { data, error } = await client.auth.verifyOtp({ email: resetEmail || $("email").value.trim().toLowerCase(), token, type: "recovery" });
        if (error) throw error;
        if (!data.session || !data.user) throw new Error("Email verification could not be completed. Request a new OTP.");
        resetStep = "password"; setMode("reset");
        $("email").value = resetEmail; $("email").readOnly = true;
        submit.textContent = "Finish";
        setStatus("Email verified. Enter your new password and confirm it.");
      } else if (mode === "reset" && resetStep === "password") {
        const password = $("password").value, confirmation = $("confirmPassword").value;
        if (password.length < 8) throw new Error("Your new password must be at least 8 characters.");
        if (password !== confirmation) throw new Error("The passwords do not match.");
        submit.disabled = true; submit.textContent = "Finishing…";
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        await client.auth.signOut();
        resetStep = "email"; resetEmail = "";
        setMode("login"); $("email").value = "";
        setStatus("Password Reset Successfully! Continue with signing in.");
      } else if (!codeSent) await sendSignupOtp();
      else await verifySignupOtp();
    } catch (error) {
      setStatus(error?.message || "Unable to complete this action. Please try again.", true);
      submit.disabled = false;
      submit.textContent = mode === "login" ? "Sign In" : mode === "reset" ? (resetStep === "email" ? "Next" : resetStep === "otp" ? "Verify" : "Finish") : (codeSent ? "Verify OTP" : "Create Account");
    }
  });

  resend.addEventListener("click", async () => {
    if (!codeSent || Date.now() < expiresAt) return;
    resend.disabled = true; submit.disabled = true;
    setStatus("Sending a new OTP…");
    try {
      const email = $("email").value.trim().toLowerCase();
      const { error } = await client.auth.resend({ type: "signup", email });
      if (error) throw error;
      otpInput.value = ""; otpInput.disabled = false;
      localStorage.setItem("wsDomainsPendingOtp", JSON.stringify({ email, expiresAt: Date.now() + 120000 }));
      startTimer(); submit.textContent = "Verify OTP";
      setStatus("A new OTP has been sent to " + email + ".");
    } catch (error) {
      resend.disabled = false; submit.disabled = false;
      setStatus(error?.message || "Unable to resend the OTP. Please try again.", true);
    }
  });

  client.auth.getSession().then(async ({ data, error }) => {
    if (error || !data.session) return;
    // A recovery email also establishes a session. Keep it on the reset form.
    if (requestedMode === "reset") {
      setMode("reset");
      setStatus("Recovery link verified. Choose a new password below.");
      return;
    }
    const { data: verified, error: verifyError } = await client.auth.getUser();
    if (!verifyError && verified.user) location.replace("/account.html");
  });
})();