(() => {
  "use strict";
  const config = window.WORLDSERVA_AUTH_CONFIG || {};
  const $ = id => document.getElementById(id);
  const status = $("status"), form = $("authForm"), submit = $("submitButton");
  const loginTab = $("loginTab"), signupTab = $("signupTab");
  const nameField = $("nameField"), termsField = $("termsField");
  const otpField = $("otpField"), otpInput = $("otp");
  const resendRow = $("resendRow"), countdown = $("countdown"), resend = $("resendOtp");
  const heading = $("authHeading"), intro = $("intro");
  let mode = "login", client, codeSent = false, expiresAt = 0, timer = null;

  const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("error", isError);
  };
  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };
  const resetCode = () => {
    stopTimer(); codeSent = false; expiresAt = 0;
    otpField.hidden = true; resendRow.hidden = true;
    otpInput.required = false; otpInput.value = "";
    $("email").readOnly = false;
  };
  const updateCountdown = () => {
    const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
    const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
    const ss = String(remaining % 60).padStart(2, "0");
    countdown.textContent = remaining ? "Code expires in " + mm + ":" + ss : "Code expired";
    if (!remaining) {
      stopTimer(); resend.disabled = false; otpInput.disabled = true;
      submit.disabled = true; setStatus("Your code has expired. Request a new OTP to continue.", true);
    }
  };
  const startTimer = () => {
    stopTimer(); expiresAt = Date.now() + 120000;
    resend.disabled = true; otpInput.disabled = false; submit.disabled = false;
    updateCountdown(); timer = setInterval(updateCountdown, 250);
  };
  const setMode = next => {
    mode = next; resetCode(); form.reset();
    const signup = mode === "signup";
    loginTab.setAttribute("aria-selected", String(!signup));
    signupTab.setAttribute("aria-selected", String(signup));
    nameField.hidden = !signup; termsField.hidden = !signup;
    $("displayName").required = signup; $("termsAccepted").required = signup;
    heading.textContent = signup ? "Create your account" : "Welcome back";
    intro.textContent = signup ? "Enter your details and we'll email you a one-time code." : "Enter your email and we'll send you a one-time sign-in code.";
    submit.textContent = "Send OTP"; setStatus("");
  };

  if (!window.supabase || !config.url || !config.publishableKey) {
    setStatus("Account access is temporarily unavailable. Please try again later.", true);
    submit.disabled = true; return;
  }
  client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  loginTab.addEventListener("click", () => setMode("login"));
  signupTab.addEventListener("click", () => setMode("signup"));
  if (new URLSearchParams(location.search).get("mode") === "signup") setMode("signup");

  const sendCode = async () => {
    const email = $("email").value.trim().toLowerCase();
    if (!email || !$("email").checkValidity()) throw new Error("Enter a valid email address.");
    if (mode === "signup") {
      if (!$("displayName").value.trim()) throw new Error("Enter your full name.");
      if (!$("termsAccepted").checked) throw new Error("Please agree to the Terms and acknowledge the Privacy Notice.");
    }
    submit.disabled = true; submit.textContent = "Sending OTP…"; setStatus("Sending your one-time code…");
    const options = mode === "signup"
      ? { shouldCreateUser: true, data: { display_name: $("displayName").value.trim() } }
      : { shouldCreateUser: false };
    const { error } = await client.auth.signInWithOtp({ email, options });
    if (error) throw error;
    codeSent = true; $("email").readOnly = true;
    otpField.hidden = false; resendRow.hidden = false; otpInput.required = true;
    otpInput.focus(); startTimer();
    submit.textContent = "Verify OTP";
    setStatus("A six-digit code has been sent to " + email + ". Enter it before the two-minute timer ends.");
  };

  const verifyCode = async () => {
    if (Date.now() >= expiresAt) {
      otpInput.disabled = true; submit.disabled = true;
      throw new Error("Your code has expired. Request a new OTP.");
    }
    const token = otpInput.value.trim();
    if (!/^\d{6}$/.test(token)) throw new Error("Enter the six-digit code sent to your email.");
    submit.disabled = true; submit.textContent = "Verifying…"; setStatus("Verifying your code…");
    const email = $("email").value.trim().toLowerCase();
    const { data, error } = await client.auth.verifyOtp({ email, token, type: "email" });
    if (error) throw error;
    if (!data.session) throw new Error("Verification did not create a session. Please request another code.");
    const { data: verified, error: verifyError } = await client.auth.getUser();
    if (verifyError || !verified.user) throw new Error("We could not verify your account session. Please try again.");
    stopTimer(); setStatus("Email verified. Opening WORLDSERVA Domains…");
    location.replace("/account.html");
  };

  form.addEventListener("submit", async event => {
    event.preventDefault(); setStatus("");
    try {
      if (!codeSent) await sendCode();
      else await verifyCode();
    } catch (error) {
      setStatus(error?.message || "Unable to complete email verification. Please try again.", true);
      submit.disabled = false; submit.textContent = codeSent ? "Verify OTP" : "Send OTP";
    }
  });

  resend.addEventListener("click", async () => {
    if (!codeSent || Date.now() < expiresAt) return;
    resetCode(); otpInput.disabled = false; resend.disabled = true;
    try { await sendCode(); }
    catch (error) { setStatus(error?.message || "Unable to resend the code. Please try again.", true); submit.disabled = false; submit.textContent = "Send OTP"; }
  });

  client.auth.getSession().then(async ({ data, error }) => {
    if (error || !data.session) return;
    const { data: verified, error: verifyError } = await client.auth.getUser();
    if (!verifyError && verified.user) location.replace("/account.html");
  });
})();