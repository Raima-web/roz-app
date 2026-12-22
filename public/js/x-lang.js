/* Roz add-ons, part 7: Hindi. Swaps the app's main words (tabs, headings, buttons, form labels) for Hindi.
   Your own entries, names and numbers stay as they are. Pick the language in Profile > Look and language. */
(function () {
  'use strict';
  const X = window.ROZX;
  if (!X) return;
  const HI = {
    'Today': 'आज', 'Money': 'पैसा', 'Food': 'खाना', 'Move': 'चलना', 'Invest': 'निवेश', 'Loans': 'लोन', 'Reports': 'रिपोर्ट', 'Calendar': 'कैलेंडर', 'Payday plan': 'सैलरी का बंटवारा', 'Safe to invest': 'कितना निवेश करना सुरक्षित है', 'Where to invest': 'कहाँ निवेश करें', 'Portfolio nudges': 'पोर्टफोलियो सुझाव', 'Watchlist and journal': 'वॉचलिस्ट और डायरी', 'Upcoming IPOs and their risks': 'आने वाले IPO और उनके जोखिम', 'My IPO tracker': 'मेरा IPO ट्रैकर', 'Pay the loan or invest?': 'लोन चुकाएँ या निवेश करें?', 'Your next 7 days': 'आपके अगले 7 दिन', 'Next 30 days': 'अगले 30 दिन', 'Past due': 'तारीख निकल गई', 'Profile': 'प्रोफ़ाइल', 'Admin': 'एडमिन', 'More': 'और',
    'Money, food and movement, every day': 'पैसा, खाना और चलना, हर दिन', 'Sign out': 'साइन आउट', 'Sign in': 'साइन इन', 'Install app': 'ऐप इंस्टॉल करें', 'Install Roz': 'Roz इंस्टॉल करें', 'Offline': 'ऑफ़लाइन',
    'Welcome to Roz': 'Roz में आपका स्वागत है', 'Email': 'ईमेल', 'Password': 'पासवर्ड', 'Forgot password?': 'पासवर्ड भूल गए?', 'Opening your dashboard…': 'आपका डैशबोर्ड खुल रहा है…', 'Connecting to your private data.': 'आपके निजी डेटा से जुड़ रहे हैं।',
    'This month': 'इस महीने', 'spent': 'खर्च', 'Earned': 'कमाई', 'Saved': 'बचत', 'Left to spend': 'खर्च के लिए बाकी', 'Spent today': 'आज का खर्च', 'Calories': 'कैलोरी', 'Steps': 'कदम', 'Investments': 'निवेश',
    'no entries yet': 'अभी कोई एंट्री नहीं', 'add what you invest': 'अपना निवेश जोड़ें', 'Quick add': 'जल्दी जोड़ें', 'Every rupee counts': 'हर रुपया मायने रखता है', 'Expense': 'खर्च', 'Income': 'आमदनी', 'Save': 'सेव करें', 'Meal': 'भोजन',
    'Where the money went this month': 'इस महीने पैसा कहाँ गया', 'Nothing spent yet this month.': 'इस महीने अभी कुछ खर्च नहीं हुआ।', 'Last 7 days': 'पिछले 7 दिन', 'Food apps vs meals': 'फ़ूड ऐप बनाम भोजन', 'Recent activity': 'हाल की गतिविधि', 'See all': 'सब देखें',
    'Your life score': 'आपका लाइफ़ स्कोर', 'Your weekly coach': 'आपका साप्ताहिक कोच', "Get this week's summary": 'इस हफ़्ते का सारांश', 'Ask Roz': 'Roz से पूछें', 'Ask': 'पूछें',
    "This month's plan": 'इस महीने की योजना', 'Edit plan': 'योजना बदलें', 'Month': 'महीना', 'Money coming in this month ₹': 'इस महीने आने वाला पैसा ₹', 'I want to save ₹': 'मैं बचाना चाहता/चाहती हूँ ₹', 'Spending money ₹': 'खर्च का पैसा ₹', 'Save plan': 'योजना सेव करें',
    'Add money entry': 'पैसे की एंट्री जोड़ें', 'Spent': 'खर्च किया', 'Amount (₹)': 'रकम (₹)', 'Amount ₹': 'रकम ₹', 'Date': 'तारीख़', 'App or shop': 'ऐप या दुकान', 'Category': 'श्रेणी', 'Paid from': 'किससे दिया', 'Paid with': 'कैसे दिया', 'Note': 'नोट',
    'Cancel edit': 'बदलाव रद्द करें', 'Cancel': 'रद्द करें', 'Close': 'बंद करें', 'Entries': 'एंट्रियाँ', 'Search': 'खोजें', 'Spending by category': 'श्रेणी के हिसाब से खर्च', 'Top apps and shops': 'सबसे ज़्यादा ऐप और दुकानें', 'Worth a look': 'ध्यान दें',
    'Bills and subscriptions': 'बिल और सब्सक्रिप्शन', 'Add a repeating bill': 'हर बार आने वाला बिल जोड़ें', 'Save bill': 'बिल सेव करें', 'Repeats': 'दोहराव', 'Every month': 'हर महीने', 'Every week': 'हर हफ़्ते', 'Every year': 'हर साल', 'Next due date': 'अगली तारीख़',
    'Category limits this month': 'इस महीने की श्रेणी सीमा', 'Category limits': 'श्रेणी सीमा', 'Save limits': 'सीमा सेव करें', 'Paste a bank SMS or app message': 'बैंक SMS या ऐप मैसेज पेस्ट करें', 'Read message': 'मैसेज पढ़ें', 'Say it': 'बोलकर बताएँ', '🎤 Speak': '🎤 बोलें',
    'Scan a bill or statement': 'बिल या स्टेटमेंट स्कैन करें', 'Month review': 'महीने की समीक्षा', 'Family budget': 'परिवार का बजट', 'Money goals': 'पैसों के लक्ष्य', 'Add goal': 'लक्ष्य जोड़ें', 'Goal': 'लक्ष्य', 'Target ₹': 'लक्ष्य ₹',
    'Tell Roz what you ate': 'Roz को बताएँ आपने क्या खाया', 'Or snap a photo of your plate': 'या अपनी थाली की फ़ोटो लें', 'Add a photo': 'फ़ोटो जोड़ें', 'Work out calories': 'कैलोरी निकालें', "Today's meals": 'आज का भोजन', 'Add a meal': 'भोजन जोड़ें', 'Add meal': 'भोजन जोड़ें', 'Add by hand': 'खुद जोड़ें',
    'Breakfast': 'नाश्ता', 'Lunch': 'दोपहर का खाना', 'Snack': 'स्नैक', 'Dinner': 'रात का खाना', 'Protein g': 'प्रोटीन g', 'Carbs g': 'कार्ब्स g', 'Fat g': 'फ़ैट g', 'What you ate': 'आपने क्या खाया', 'Water': 'पानी',
    'Steps that day': 'उस दिन के कदम', 'Save steps': 'कदम सेव करें', 'Walk, run or workout': 'चलना, दौड़ना या कसरत', 'Add activity': 'गतिविधि जोड़ें', 'Activity': 'गतिविधि', 'Walk': 'चलना', 'Run': 'दौड़', 'Cycle': 'साइकिल', 'Gym': 'जिम', 'Yoga': 'योग', 'Sport': 'खेल', 'Swim': 'तैराकी', 'Minutes': 'मिनट', 'Distance km': 'दूरी km',
    'Your investments': 'आपके निवेश', 'Add an investment': 'निवेश जोड़ें', 'Holdings': 'होल्डिंग्स', 'Refresh prices': 'भाव ताज़ा करें', 'Net worth': 'कुल संपत्ति', 'Where your money is': 'आपका पैसा कहाँ है', 'Portfolio check-up': 'पोर्टफ़ोलियो जाँच', 'What if?': 'अगर ऐसा हो तो?', 'IPOs': 'IPO',
    'Your loans': 'आपके लोन', 'Add a loan': 'लोन जोड़ें', 'Credit card': 'क्रेडिट कार्ड', 'Personal loan': 'पर्सनल लोन', 'Home loan': 'होम लोन', 'Monthly EMI ₹': 'मासिक EMI ₹', 'Pay off faster': 'जल्दी चुकाएँ', 'History': 'इतिहास',
    'Your year': 'आपका साल', 'Money by month': 'महीने के हिसाब से पैसा', 'Health by month': 'महीने के हिसाब से सेहत', 'Health trends: last 8 weeks': 'सेहत: पिछले 8 हफ़्ते', 'Export CSV': 'CSV डाउनलोड करें', 'Year': 'साल',
    'Your goals': 'आपके लक्ष्य', 'Monthly spending budget ₹': 'मासिक खर्च बजट ₹', 'Monthly saving goal ₹': 'मासिक बचत लक्ष्य ₹', 'Daily calories': 'रोज़ की कैलोरी', 'Daily protein g': 'रोज़ का प्रोटीन g', 'Daily steps': 'रोज़ के कदम', 'Body weight kg': 'वज़न kg', 'Daily water ml': 'रोज़ का पानी ml', 'Save goals': 'लक्ष्य सेव करें',
    'Your profile': 'आपकी प्रोफ़ाइल', 'Name': 'नाम', 'Save name': 'नाम सेव करें', 'Change password': 'पासवर्ड बदलें', 'New password': 'नया पासवर्ड', 'Type it again': 'फिर से लिखें', 'Roz on your phone': 'आपके फ़ोन पर Roz', 'Daily reminder': 'रोज़ का रिमाइंडर', 'Remind me to log my day': 'दिन लिखने की याद दिलाएँ', 'At': 'समय', 'Send a test': 'टेस्ट भेजें', 'App version:': 'ऐप वर्ज़न:',
    // add-ons
    'Daily check-in': 'रोज़ का चेक-इन', 'Mood': 'मूड', 'Energy': 'ऊर्जा', 'Slept (hours)': 'नींद (घंटे)', 'Habits': 'आदतें', 'Edit habits': 'आदतें बदलें', 'Your habits': 'आपकी आदतें', 'Add': 'जोड़ें',
    'Body and sleep': 'शरीर और नींद', 'Weight kg': 'वज़न kg', 'Waist cm': 'कमर cm', 'Goal weight kg': 'लक्ष्य वज़न kg', 'Weight': 'वज़न', 'Waist': 'कमर', 'Sleep, last 7 days': 'नींद, पिछले 7 दिन', 'What your check-ins say': 'आपके चेक-इन क्या कहते हैं',
    'Your usual meals': 'आपके रोज़ के भोजन', 'Save a meal': 'भोजन सेव करें', 'Split and who owes whom': 'बँटवारा और किसका किस पर उधार', 'Add a split': 'बँटवारा जोड़ें', 'Settle': 'हिसाब करें', 'Recent splits': 'हाल के बँटवारे', 'owes you': 'आपको देना है', 'you owe': 'आपको देना है',
    'Trips and events': 'यात्रा और कार्यक्रम', 'Add a trip or event': 'यात्रा या कार्यक्रम जोड़ें', 'Sinking funds': 'सालाना खर्च फ़ंड', 'Add a fund': 'फ़ंड जोड़ें', 'Add money': 'पैसा जोड़ें', 'Spent it': 'खर्च हो गया', 'Edit': 'बदलें',
    'Receipts and warranties': 'रसीदें और वारंटी', 'Add a receipt': 'रसीद जोड़ें', 'Photo': 'फ़ोटो', 'Insurance and renewals': 'बीमा और रिन्यूअल', 'Add a policy': 'पॉलिसी जोड़ें', 'Paid': 'भर दिया', 'Emergency fund': 'इमरजेंसी फ़ंड', 'Choose what counts': 'क्या गिनें चुनें',
    'Tax planner': 'टैक्स प्लानर', 'New regime': 'नई व्यवस्था', 'Old regime': 'पुरानी व्यवस्था', 'You save': 'आपकी बचत', 'Earn more: freelance finder': 'और कमाएँ: फ्रीलांस खोजें', 'Find gigs for me': 'मेरे लिए काम खोजें', 'Your work profile': 'आपकी काम की प्रोफ़ाइल', 'Open': 'खोलें', 'Log earnings': 'कमाई लिखें',
    'Backup and restore': 'बैकअप और रीस्टोर', 'Download backup': 'बैकअप डाउनलोड करें', 'Restore from a file': 'फ़ाइल से रीस्टोर करें', 'Security': 'सुरक्षा', 'App lock on this device': 'इस फ़ोन पर ऐप लॉक', 'Set a PIN': 'PIN बनाएँ', 'Change PIN': 'PIN बदलें', 'Turn off': 'बंद करें',
    '2-step sign-in': '2-स्टेप साइन इन', 'Turn on 2-step sign-in': '2-स्टेप साइन इन चालू करें', 'Look and language': 'रूप और भाषा', 'Theme': 'थीम', 'Text size': 'अक्षर का आकार', 'Language': 'भाषा', 'Match phone': 'फ़ोन जैसा', 'Light': 'हल्का', 'Dark': 'गहरा', 'Normal': 'सामान्य', 'Large': 'बड़ा', 'Larger': 'और बड़ा',
    'Roz is locked': 'Roz लॉक है', 'Coming up:': 'आने वाला:', 'Back up': 'बैकअप लें', 'Later': 'बाद में',
  };
  const ATTR = ['placeholder', 'aria-label', 'title'];
  let on = false, obs = null;
  const PAT = [
    [/^Good morning, (.+)$/, 'सुप्रभात, $1'], [/^Good afternoon, (.+)$/, 'नमस्ते, $1'], [/^Good evening, (.+)$/, 'शुभ संध्या, $1'],
    [/^spent of (₹[\d,]+) budget \((\d+)%\)$/, '$1 बजट में से खर्च ($2%)'], [/^of ([\d,]+)$/, 'लक्ष्य $1'], [/^(\d+) payments?$/, '$1 भुगतान'],
    [/^(\d+) entr(y|ies)$/, '$1 एंट्री'], [/^Financial year (.+)$/, 'वित्त वर्ष $1'],
  ];
  const tr = (s) => { const k = s.trim(); if (!k) return null; const h = HI[k]; if (h) return s.replace(k, h); for (const [re, to] of PAT) if (re.test(k)) return s.replace(k, k.replace(re, to)); return null; };
  function walk(root) {
    if (!on || !root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement && !n.parentElement.closest('script,style,textarea,input,select option[value],.rows,.xgigs,#chatLog,code,pre') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    for (const n of list) { const t = tr(n.nodeValue); if (t != null && t !== n.nodeValue) n.nodeValue = t; }
    if (root.querySelectorAll) for (const el of root.querySelectorAll('[placeholder],[aria-label],[title]')) for (const a of ATTR) { const v = el.getAttribute(a); if (v) { const t = tr(v); if (t != null && t !== v) el.setAttribute(a, t); } }
  }
  X.setLang = (l) => {
    if (l !== 'hi') { if (on) location.reload(); return; }
    on = true; document.documentElement.lang = 'hi'; walk(document.body);
    if (!obs) {
      let pend = new Set(), sched = false;
      obs = new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) pend.add(n.nodeType === 3 ? n.parentElement : n); if (!sched) { sched = true; requestAnimationFrame(() => { sched = false; const p = pend; pend = new Set(); obs.disconnect(); p.forEach((n) => n && n.isConnected && walk(n)); obs.observe(document.body, { childList: true, subtree: true }); }); } });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  };
  if ((localStorage.getItem('roz-lang') || 'en') === 'hi') X.setLang('hi');
})();
