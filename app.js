const db = supabase.createClient(
  "https://sztjlmkuadlscnblulww.supabase.co",
  "sb_publishable__LvETV11SugksDIBOtL1SQ_aNyIsSv_"
);
const $ = id => document.getElementById(id);
const say = text => { $("msg").textContent = text; };
async function currentUser() {
  const { data } = await db.auth.getSession();
  return data.session ? data.session.user : null;
}

async function loginPage() {
  const show = user => {
    $("forms").hidden = !!user;
    $("account").hidden = !user;
    if (user) $("who").textContent = user.email;
  };
  show(await currentUser());
  async function run(action) {
    const email = $("email").value.trim(), password = $("password").value;
    const name = $("name").value.trim();
    if (!email || !password) return say("Enter your email and password.");
    if (action === "signup" && !name) return say("Enter your name.");
    say("Please wait...");
    const { data, error } = action === "signup"
      ? await db.auth.signUp({ email, password, options: { data: { name } } })
      : await db.auth.signInWithPassword({ email, password });
    if (error) return say(error.message);
    if (!data.session) return say("Check your email to confirm your account.");
    say("You are logged in.");
    show(data.user);
  }
  $("signup").onclick = () => run("signup");
  $("login").onclick = () => run("login");
  $("logout").onclick = async () => { await db.auth.signOut(); say("Logged out."); show(null); };
}

async function lessonPage(lesson) {
  const user = await currentUser();
  if (!user) { $("done").hidden = true; return say("Log in to save your progress."); }
  const { error } = await db.from("progress")
    .upsert({ user_id: user.id, lesson }, { onConflict: "user_id,lesson", ignoreDuplicates: true });
  if (error) return say("Could not save: " + error.message);
  const { data } = await db.from("progress").select("completed_at")
    .eq("user_id", user.id).eq("lesson", lesson).maybeSingle();
  const finished = () => { $("done").hidden = true; say("✅ You completed this lesson."); };
  if (data && data.completed_at) return finished();
  $("done").onclick = async () => {
    const { error } = await db.from("progress")
      .update({ completed_at: new Date().toISOString() })
      .eq("user_id", user.id).eq("lesson", lesson);
    if (error) return say("Could not save: " + error.message);
    finished();
  };
}

async function adminPage() {
  if (!(await currentUser())) return say("Log in first.");
  const { data: admin } = await db.rpc("is_admin");
  if (!admin) return say("This page is only for the admin.");
  const [p, g] = await Promise.all([
    db.from("profiles").select("id,name,email"),
    db.from("progress").select("user_id,lesson,completed_at")
  ]);
  if (p.error || g.error) return say((p.error || g.error).message);
  say(p.data.length + " students");
  for (const s of p.data) {
    const mine = g.data.filter(x => x.user_id === s.id);
    const row = $("rows").insertRow();
    for (const text of [
      s.name || "", s.email,
      mine.map(x => x.lesson).join(", "),
      mine.filter(x => x.completed_at).map(x => x.lesson).join(", ")
    ]) row.insertCell().textContent = text;
  }
}
