
/* =================================================
   SINDRAMAS - AUTENTICACION Y HOGAR
   Version 1.0
================================================= */

(() => {
  const config = window.SINDRAMAS_CONFIG;

  const authScreen = document.getElementById("authScreen");
  const authForm = document.getElementById("authForm");
  const authMessage = document.getElementById("authMessage");
  const authSubmit = document.getElementById("authSubmit");
  const toggleAuthMode = document.getElementById("toggleAuthMode");
  const authSubtitle = document.getElementById("authSubtitle");

  const householdSetup = document.getElementById("householdSetup");
  const createHouseholdForm = document.getElementById("createHouseholdForm");
  const joinHouseholdForm = document.getElementById("joinHouseholdForm");
  const readyPanel = document.getElementById("readyPanel");

  const emailField = document.getElementById("authEmail");
  const emailKey = "sindramas_last_email";
  function rememberEmail(email) { try { if(email) localStorage.setItem(emailKey,email); } catch {} }
  try { emailField.value = localStorage.getItem(emailKey) || emailField.value; } catch {}
  emailField.autocomplete = "username";
  let isSignUp = false;
  let currentInviteCode = "";

  function showMessage(message, type = "info") {
    authMessage.textContent = message;
    authMessage.className = "auth-message " + type;
  }

  function clearMessage() {
    showMessage("");
  }

  function showLogin() {
    authForm.hidden = false;
    toggleAuthMode.hidden = true;
    householdSetup.hidden = true;
    readyPanel.hidden = true;

    authSubtitle.textContent =
      "Organizarnos mejor también es cuidarnos.";

    clearMessage();
  }

  function showHouseholdSetup() {
    authForm.hidden = true;
    toggleAuthMode.hidden = true;
    householdSetup.hidden = false;
    readyPanel.hidden = true;

    authSubtitle.textContent =
      "Tu cuenta ya está preparada. Ahora crea vuestro hogar o únete al de otra persona.";

    clearMessage();
  }

  function showReadyPanel() {
    authForm.hidden = true;
    toggleAuthMode.hidden = true;
    householdSetup.hidden = true;
    readyPanel.hidden = false;

    authSubtitle.textContent =
      "Vuestro espacio compartido está preparado.";

    clearMessage();
  }

  function getCurrentRedirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  // Comprobar la configuración antes de conectar.

  if (!config ||
      !config.SUPABASE_URL ||
      !config.SUPABASE_PUBLISHABLE_KEY ||
      config.SUPABASE_URL.includes("PEGA_AQUI") ||
      config.SUPABASE_PUBLISHABLE_KEY.includes("PEGA_AQUI")) {

    showMessage(
      "Falta configurar la URL o la clave pública de Supabase.",
      "error"
    );

    return;
  }

  if (!window.supabase ||
      typeof window.supabase.createClient !== "function") {

    showMessage(
      "No se ha podido cargar la biblioteca de Supabase. Comprueba tu conexión a Internet.",
      "error"
    );

    return;
  }

  const sb = window.supabase.createClient(
    config.SUPABASE_URL,
    config.SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        experimental: { passkey: true },
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  // =============================================
  // REGISTRO E INICIO DE SESION
  // =============================================

  const passkeyLogin = document.createElement("button");
  passkeyLogin.type = "button";
  passkeyLogin.className = "primary-button";
  passkeyLogin.textContent = "Entrar con Face ID o huella";
  authForm.append(passkeyLogin);
  const enroll = document.createElement("button");
  enroll.type = "button";
  enroll.textContent = "Configurar acceso biométrico";
  enroll.className = "primary-button";
  document.getElementById("appContent").prepend(enroll);
  async function biometric(button, method) {
    button.disabled = true;
    try {
      if (!window.PublicKeyCredential || typeof sb.auth[method] !== "function") throw Error("Acceso biométrico no disponible en este dispositivo.");
      const {error} = await sb.auth[method]();
      if(error) throw error;
      if(method === "registerPasskey") alert("Clave de acceso registrada. Puedes usarla al iniciar sesión.");
    } catch(e) { if(method === "registerPasskey") alert(e.message); else showMessage(e.message,"error"); }
    finally {button.disabled=false;}
  }
  passkeyLogin.onclick=()=>biometric(passkeyLogin,"signInWithPasskey");
  enroll.onclick=()=>biometric(enroll,"registerPasskey");
  toggleAuthMode.addEventListener("click", () => {
    isSignUp = !isSignUp;

    authSubmit.textContent = isSignUp
      ? "Crear mi cuenta"
      : "Entrar";

    toggleAuthMode.textContent = isSignUp
      ? "Ya tengo cuenta. Iniciar sesión"
      : "¿No tienes cuenta? Crear cuenta";

    document.getElementById("authPassword").autocomplete =
      isSignUp ? "new-password" : "current-password";

    clearMessage();
  });

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("authEmail")
      .value.trim().toLowerCase();

    const password = document.getElementById("authPassword").value;

    if (!email || !password) {
      showMessage("Introduce tu correo y contraseña.", "error");
      return;
    }

    authSubmit.disabled = true;
    authSubmit.textContent = "Procesando...";

    try {
      if (isSignUp) {

        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getCurrentRedirectUrl()
          }
        });

        if (error) throw error;

        if (data.session) {
          showMessage("Cuenta creada correctamente.", "success");
          await loadUserAndHousehold(data.session);

        } else {
          showMessage(
            "Cuenta creada. Revisa tu correo y confirma el registro. Después vuelve a SinDramas e inicia sesión.",
            "success"
          );
        }

      } else {

        const { data, error } = await sb.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        await loadUserAndHousehold(data.session);

      }

    } catch (error) {
      console.error("Error de autenticación:", error);
      showMessage(error.message || "No se ha podido completar la operación.", "error");

    } finally {
      authSubmit.disabled = false;
      authSubmit.textContent = isSignUp
        ? "Crear mi cuenta"
        : "Entrar";
    }
  });

  // =============================================
  // CARGAR USUARIO Y COMPROBAR SU HOGAR
  // =============================================

  async function loadUserAndHousehold(session) {
    if(session?.user?.email) rememberEmail(session.user.email);

    if (!session) {
      document.getElementById("appContent").hidden = true;
      if (window.sdDisconnect) window.sdDisconnect();
      authScreen.hidden = false;
      showLogin();
      return;
    }

    authScreen.hidden = false;
    authForm.hidden = true;
    toggleAuthMode.hidden = true;
    householdSetup.hidden = true;
    readyPanel.hidden = true;

    authSubtitle.textContent =
      "Sesión iniciada: " + session.user.email;

    showMessage("Comprobando vuestro hogar...", "info");

    try {

      const { data: membership, error: memberError } = await sb
        .from("sd_household_members")
        .select("household_id, role")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (memberError) throw memberError;

      if (!membership) {
        document.getElementById("appContent").hidden = true;
        if(window.sdDisconnect) window.sdDisconnect();
        showLogin();
        showMessage("Acceso reservado a los miembros del hogar.", "error");
        return;
      }

      const { data: household, error: householdError } = await sb
        .from("sd_households")
        .select("id, name, invite_code")
        .eq("id", membership.household_id)
        .maybeSingle();

      if (householdError) throw householdError;

      if (!household) {
        throw new Error("No se ha podido localizar vuestro hogar.");
      }

      document.getElementById("readyEmail").textContent =
        session.user.email;

      document.getElementById("readyHouseholdName").textContent =
        household.name;

      document.getElementById("readyInviteCode").textContent =
        household.invite_code;

      currentInviteCode = household.invite_code;

      showReadyPanel();
      if (window.sdConnect) await window.sdConnect(sb, session, household);
      authScreen.hidden = true;
      document.getElementById("appContent").hidden = false;

    } catch (error) {
      console.error("Error al consultar el hogar:", error);
      showMessage(
        "Error al consultar el hogar: " + error.message,
        "error"
      );
    }
  }

  // =============================================
  // CREAR HOGAR
  // =============================================

  createHouseholdForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("householdName")
      .value.trim() || "Nuestro hogar";

    const button = document.getElementById("createHouseholdButton");

    button.disabled = true;
    button.textContent = "Creando hogar...";

    try {

      const { data, error } = await sb.rpc(
        "sd_create_household",
        { p_name: name }
      );

      if (error) throw error;

      if (!data || !data.length) {
        throw new Error("No se ha recibido la información del hogar.");
      }

      showMessage(
        "¡Vuestro hogar se ha creado correctamente!",
        "success"
      );

      const { data: sessionData } = await sb.auth.getSession();

      await loadUserAndHousehold(sessionData.session);

    } catch (error) {
      console.error("Error al crear hogar:", error);
      showMessage(error.message, "error");

    } finally {
      button.disabled = false;
      button.textContent = "Crear hogar";
    }
  });

  // =============================================
  // UNIRSE A UN HOGAR
  // =============================================

  joinHouseholdForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const code = document.getElementById("inviteCode")
      .value.trim().toUpperCase();

    const button = document.getElementById("joinHouseholdButton");

    if (!code) {
      showMessage("Introduce el código de invitación.", "error");
      return;
    }

    button.disabled = true;
    button.textContent = "Uniéndote...";

    try {

      const { data, error } = await sb.rpc(
        "sd_join_household",
        { p_invite_code: code }
      );

      if (error) throw error;

      if (!data || !data.length) {
        throw new Error("No se ha podido completar la invitación.");
      }

      const { data: sessionData } = await sb.auth.getSession();

      await loadUserAndHousehold(sessionData.session);

    } catch (error) {
      console.error("Error al unirse:", error);
      showMessage(error.message, "error");

    } finally {
      button.disabled = false;
      button.textContent = "Unirme al hogar";
    }
  });

  // =============================================
  // COPIAR CODIGO DE INVITACION
  // =============================================

  document.getElementById("copyInviteButton")
    .addEventListener("click", async () => {

      try {
        await navigator.clipboard.writeText(currentInviteCode);
        showMessage("Código copiado correctamente.", "success");
      } catch (error) {
        showMessage(
          "No se ha podido copiar. Puedes seleccionar el código manualmente.",
          "error"
        );
      }
    });

  // =============================================
  // CERRAR SESION
  // =============================================

  document.getElementById("signOutButton")
    .addEventListener("click", async () => {

      const { error } = await sb.auth.signOut();

      if (error) {
        showMessage(error.message, "error");
        return;
      }

      showLogin();
    });

  // =============================================
  // DETECTAR CAMBIOS DE SESION
  // =============================================

  sb.auth.onAuthStateChange((_event, session) => {

    // La comprobación de la base de datos se ejecuta
    // fuera del callback de autenticación.
    window.setTimeout(() => {
      loadUserAndHousehold(session);
    }, 0);

  });

  // =============================================
  // COMPROBAR SESION AL ABRIR LA WEB
  // =============================================

  async function initialize() {

    try {

      const { data, error } = await sb.auth.getSession();

      if (error) throw error;

      await loadUserAndHousehold(data.session);

    } catch (error) {
      console.error("Error de conexión:", error);
      showMessage(
        "No se ha podido conectar con Supabase: " + error.message,
        "error"
      );
    }

  }

  initialize();

})();

