import sys

path = r'D:\Ai Local Probelm Reporting\frontend\src\components\Dashboard.jsx'
with open(path, 'r', encoding='utf-8') as f:
    src = f.read()

# 1. Inject handleChatRedirect after the navigateTo function
OLD = "        if (page === \"Report Problem\") {\n            openReportForm();\n        }\n    }"
NEW = OLD + """

    // Called by ChatWidget when user clicks \"Continue to Report Problem\"
    // draft: { title, category, location, description }
    function handleChatRedirect(draft) {
        stopCamera();
        setMenuOpen(false);
        setSelectedReport(null);
        setSearch(\"\");
        setFilter(\"All\");
        setMessage(\"\");

        // Pre-fill the form with chatbot-collected data
        setForm({
            title: draft.title || \"\",
            category: draft.category || \"Other\",
            location: draft.location || \"\",
            description: draft.description || \"\",
        });
        setImageFile(null);
        setImagePreview(null);
        setGpsCoords(null);
        setGpsError(\"\");

        setShowForm(true);
        setActivePage(\"Report Problem\");
    }"""

if OLD in src:
    src = src.replace(OLD, NEW, 1)
    print("navigateTo patch: OK")
else:
    # Try CRLF
    OLD_CR = OLD.replace("\n", "\r\n")
    NEW_CR = NEW.replace("\n", "\r\n")
    if OLD_CR in src:
        src = src.replace(OLD_CR, NEW_CR, 1)
        print("navigateTo patch (CRLF): OK")
    else:
        print("ERROR: navigateTo target not found")
        sys.exit(1)

# 2. Update ChatWidget prop
OLD2 = '<ChatWidget user={user} />'
NEW2 = '<ChatWidget user={user} onRedirectToReport={handleChatRedirect} />'
if OLD2 in src:
    src = src.replace(OLD2, NEW2, 1)
    print("ChatWidget prop patch: OK")
else:
    print("ERROR: ChatWidget not found")
    sys.exit(1)

with open(path, 'w', encoding='utf-8') as f:
    f.write(src)
print("Done.")
