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
    if (!email || !password) return say("ইমেইল আর পাসওয়ার্ড লিখুন।");
    if (action === "signup" && !name) return say("আপনার নাম লিখুন।");
    say("একটু অপেক্ষা করুন...");
    const { data, error } = action === "signup"
      ? await db.auth.signUp({ email, password, options: { data: { name } } })
      : await db.auth.signInWithPassword({ email, password });
    if (error) return say(explain(error.message));
    if (!data.session) return say("অ্যাকাউন্ট চালু করতে ইমেইল দেখুন।");
    say("লগইন হয়েছে।");
    show(data.user);
  }
  $("signup").onclick = () => run("signup");
  $("login").onclick = () => run("login");
  $("logout").onclick = async () => { await db.auth.signOut(); say("লগআউট হয়েছে।"); show(null); };
}

async function lessonPage(lesson) {
  const user = await currentUser();
  if (!user) { $("done").hidden = true; return say("অগ্রগতি সেভ করতে লগইন করুন।"); }
  const { error } = await db.from("progress")
    .upsert({ user_id: user.id, lesson }, { onConflict: "user_id,lesson", ignoreDuplicates: true });
  if (error) return say("সেভ হয়নি: " + error.message);
  const { data } = await db.from("progress").select("completed_at")
    .eq("user_id", user.id).eq("lesson", lesson).maybeSingle();
  const finished = () => { $("done").hidden = true; say("✅ আপনি এই লেসন শেষ করেছেন।"); };
  if (data && data.completed_at) return finished();
  const dayOneChecks = document.body.dataset.lesson === "day1"
    ? [...document.querySelectorAll('#assignment ~ .card input[type="checkbox"]')]
    : [];
  const updateDayOneGate = () => {
    if (dayOneChecks.length) $("done").hidden = !dayOneChecks.every(x => x.checked);
  };
  dayOneChecks.forEach(x => x.addEventListener("change", updateDayOneGate));
  updateDayOneGate();
  $("done").onclick = async () => {
    if (dayOneChecks.length && !dayOneChecks.every(x => x.checked)) {
      return say("আগে Day 1-এর সব প্র্যাকটিস চেকলিস্ট সম্পন্ন করুন।");
    }
    const { error } = await db.from("progress")
      .update({ completed_at: new Date().toISOString() })
      .eq("user_id", user.id).eq("lesson", lesson);
    if (error) return say("সেভ হয়নি: " + error.message);
    finished();
  };
}

async function adminPage() {
  if (!(await currentUser())) return say("আগে লগইন করুন।");
  const { data: admin } = await db.rpc("is_admin");
  if (!admin) return say("এই পেজ শুধু অ্যাডমিনের জন্য।");
  const [p, g] = await Promise.all([
    db.from("profiles").select("id,name,email"),
    db.from("progress").select("user_id,lesson,completed_at")
  ]);
  if (p.error || g.error) return say((p.error || g.error).message);
  say(p.data.length + " জন শিক্ষার্থী");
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

function explain(m) {
  const known = {
    "Invalid login credentials": "ইমেইল বা পাসওয়ার্ড মিলছে না। অ্যাকাউন্ট না থাকলে আগে 'নতুন অ্যাকাউন্ট খুলুন' চাপুন।",
    "User already registered": "এই ইমেইলে অ্যাকাউন্ট আছে। 'লগইন' চাপুন।",
    "Email not confirmed": "ইমেইল কনফার্ম করা হয়নি।"
  };
  return known[m] || "সমস্যা: " + m;
}


/* AI Learning Buddy — connects to the existing Supabase Edge Function. */
async function aiPage() {
  if (!(await currentUser())) {
    const askButton = $("ask");
    if (askButton) askButton.disabled = true;
    return say("প্রশ্ন করতে আগে লগইন করুন।");
  }
  const askButton = $("ask");
  if (!askButton) return;
  askButton.onclick = async () => {
    const question = $("q").value.trim();
    if (!question) return say("প্রশ্ন লিখুন।");
    askButton.disabled = true;
    say("উত্তর খুঁজছি...");
    $("answer").textContent = "";
    try {
      const { data, error } = await db.functions.invoke("rapid-endpoint", { body: { question } });
      if (error) {
        const info = await error.context?.json?.().catch(() => null);
        say(info?.error || "AI সেবা এখন পাওয়া যাচ্ছে না: " + error.message);
        return;
      }
      if (!data || typeof data.answer !== "string") {
        say("এই মুহূর্তে সঠিক উত্তর পাওয়া যায়নি। পরে আবার চেষ্টা করুন।");
        return;
      }
      say("");
      $("answer").textContent = data.answer;
    } catch (error) {
      say("সংযোগে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      askButton.disabled = false;
    }
  };
}

async function dashboardPage() {
  const user = await currentUser();
  if (!user) {
    $("dashWelcome").textContent = "অগ্রগতি দেখতে আগে লগইন করুন।";
    $("lessonRows").innerHTML = '<tr><td colspan="4">আপনার অ্যাকাউন্টে প্রবেশ করুন।</td></tr>';
    return;
  }
  $("dashWelcome").textContent = "স্বাগতম, " + (user.user_metadata?.name || user.email) + "।";
  const { data, error } = await db.from("progress").select("lesson,completed_at").eq("user_id", user.id);
  if (error) { say("অগ্রগতি লোড হয়নি: " + error.message); return; }
  const rows = data || [];
  const days = [["day1","Excel পরিচিতি ও ডেটা এন্ট্রি"],["day2","Formatting & Basic Formulas"],["day3","SUM, AVERAGE, COUNT"],["day4","IF, SUMIF, COUNTIF"],["day5","Sorting & Filtering"],["day6","Charts & Data Analysis"],["day7","Practical Accounting Project"]];
  const completed = new Set(rows.filter(x => x.completed_at).map(x => x.lesson));
  const count = completed.size, pct = Math.round(count / days.length * 100);
  $("totalLessons").textContent = days.length; $("completedLessons").textContent = count; $("completionRate").textContent = pct + "%";
  $("progressFill").style.width = pct + "%"; $("progressText").textContent = count + " / " + days.length + " টি লেসন সম্পন্ন";
  for (const [id,title] of days) {
    const tr = $("lessonRows").insertRow();
    tr.insertCell().textContent = id.toUpperCase(); tr.insertCell().textContent = title;
    tr.insertCell().textContent = completed.has(id) ? "সম্পন্ন" : "বাকি";
    const link = document.createElement("a"); link.href = id + ".html"; link.textContent = "লেসন খুলুন"; tr.insertCell().append(link);
  }
  $("dashLogout").onclick = async () => { await db.auth.signOut(); window.location.href = "login.html"; };
}
