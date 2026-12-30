from html.parser import HTMLParser
from pathlib import Path
import sys
import re

class SourceParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.tag = None
        self.parts = []
        self.scripts = []
        self.styles = []
        self.attrs = {}

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.tag, self.parts, self.attrs = tag, [], dict(attrs)

    def handle_data(self, data):
        if self.tag:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag:
            target = self.scripts if tag == "script" else self.styles
            target.append((self.attrs, "".join(self.parts)))
            self.tag = None

root = Path(__file__).resolve().parents[1]
parser = SourceParser()
parser.feed(Path(sys.argv[1]).read_text(encoding="utf-8"))
legacy = root / "public" / "legacy"
legacy.mkdir(parents=True, exist_ok=True)
css = "\n".join(s for _, s in parser.styles)
# Use Tailwind for shared layout utilities while retaining the original
# responsive and component-specific rules.
for original, utility in {
    ".grow{flex:1;min-width:0}": ".grow{@apply flex-1 min-w-0}",
    ".row{display:flex;gap:.6rem;align-items:center}": ".row{@apply flex items-center gap-[.6rem]}",
    ".sp{justify-content:space-between}": ".sp{@apply justify-between}",
    ".sm{font-size:.87rem}": ".sm{@apply text-[.87rem]}",
}.items():
    css = css.replace(original, utility)
for original, utility in {
    "display:inline-flex;align-items:center;justify-content:center": "@apply inline-flex items-center justify-center;",
    "display:flex;align-items:center": "@apply flex items-center;",
    "display:grid;place-items:center": "@apply grid place-items-center;",
    "display:flex;flex-direction:column": "@apply flex flex-col;",
    "position:sticky;top:0": "@apply sticky top-0;",
}.items():
    css = css.replace(original + ";", utility)
    css = css.replace(original + "}", utility + "}")
(root / "src" / "original.css").write_text(css, encoding="utf-8")
names = ["jspdf.js", "autotable.js", "xlsx.js", "tcc-src.txt", "app.js",
         "fa-lib.txt", "fa-det.txt", "fa-det-m.txt",
         "fa-lm.txt", "fa-lm-m.txt", "fa-rec.txt", "fa-rec-m.txt"]
assert len(parser.scripts) == len(names)
for name, (attrs, source) in zip(names, parser.scripts):
    if name == "app.js":
        start = source.index("function shell(){")
        end = source.index("\nACT.mn=", start)
        source = source[:start] + """function shell(){
 const q=[['leads','newLead','New lead','user'],['quotations','newQuote','New quotation','doc'],['orders','newOrder','New order','cart'],['dispatch','dispPick','Dispatch goods','truck'],['payments','newReceipt','Receive payment','rup'],['po','newPO','New purchase order','cart'],['receiving','newGrn','Receive goods','box'],['sreturns','retPick','Sales return','back'],['preturns','retPPick','Purchase return','back'],['vendorpay','newVPay','Pay vendor','rup'],['attendance','goAtt','Mark attendance','clock'],['inventory','trN','Move stock between godowns','swap'],['daybook','jvN','Expense or voucher','doc']].filter(x=>can(x[0],'w'));
 window.ganeshUI.shell({q, ai:can('ai'), employee:!!ME.empId, name:ME.name, role:ME.role, mark:mark('st'), icons:IC, footer:aiH(), ask:v=>ACT.askTop(v), initials:init(ME.name)});
}""" + source[end:]
        start = source.index(" $('#root').innerHTML=", source.index("function login("))
        end = source.index("\n $('#sp').onclick", start)
        source = source[:start] + """
 window.ganeshUI.login({scene:SCN, mark:mark(), icons:IC, message:msg||'', demos:dm.map(u=>({username:u.username,role:u.role})), phone:[S.settings.phone,S.settings.phone2].filter(Boolean).join(' or ')});
""" + source[end:]
        source = source.replace("m.innerHTML=p();", "window.ganeshUI.view(p());")
        # Replace literal contact numbers from the supplied app before publishing.
        numbers = {}
        def replace_contact(match):
            quote, number = match.group(1), match.group(2)
            if number not in numbers:
                numbers[number] = str(len(numbers) + 1).zfill(10)
            return quote + numbers[number] + quote
        source = re.sub(r"""(['"])([6-9]\d{9})\1""", replace_contact, source)
        source = re.sub(r"(settings:\{name:'Ganesh Sanitaryware',phone:)'\d{10}'", r"\1''", source)
        from modernize import modernize
        source = modernize(root, source)
    (legacy / name).write_text(source, encoding="utf-8")
