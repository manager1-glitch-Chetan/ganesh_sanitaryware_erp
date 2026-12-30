"""Apply the app's asset and interface improvements to the extracted source."""
from pathlib import Path
import base64
import json
import re

def modernize(root, source):
    root = Path(root)
    public = root / "public"
    products = public / "products"
    branding = public / "branding"
    products.mkdir(parents=True, exist_ok=True)
    branding.mkdir(parents=True, exist_ok=True)
    match = re.search(r'const PIC=(\{.*?\});const PICT=(\{.*?\});const SCN=(".*?");', source)
    if match:
        pictures = json.loads(match[1])
        for name, data in pictures.items():
            (products / (name + ".webp")).write_bytes(base64.b64decode(data.split(",", 1)[1]))
        scene = json.loads(match[3])
        (branding / "login.webp").write_bytes(base64.b64decode(scene.split(",", 1)[1]))
        replacement = (
            "const ASSET_BASE=new URL('../',document.currentScript.src);"
            "const PIC=Object.fromEntries(" + json.dumps(list(pictures)) +
            ".map(k=>[k,new URL('products/'+k+'.webp',ASSET_BASE).href]));"
            "const PICT=PIC;const SCN=new URL('branding/login.webp',ASSET_BASE).href;"
        )
        source = source[:match.start()] + replacement + source[match.end():]

    def change(old, new):
        nonlocal source
        if old not in source:
            raise ValueError("Missing source marker: " + old[:70])
        source = source.replace(old, new, 1)

    change(
        "AFTER.tally=()=>{const f=$('#tcc');f.srcdoc=$('#tcc-src').textContent.replaceAll('<\\\\/script','</script').replace('<style>','<style>'+$('#fontcss').textContent)};",
        """AFTER.tally=async()=>{const f=$('#tcc');try{
 await window.ganeshAssets.reports();
 const html=await window.ganeshAssets.text('tcc-src.txt');
 const theme=await window.ganeshAssets.text('tally-theme.css');
 if(f.isConnected)f.srcdoc=html.replaceAll('<\\\\/script','</script').replace('</head>','<style>'+theme+'</style></head>');
 }catch(e){if(f.isConnected)f.srcdoc='<p>Unable to load Tally. Reopen this section to retry.</p>';console.error(e)}};"""
    )
    change("async function pdfMk(o){try{", "async function pdfMk(o){try{await window.ganeshAssets.reports();")
    change("const xls=(name,cols,rows)=>{", "const xls=async(name,cols,rows)=>{await window.ganeshAssets.reports();")
    change("function faceLib(){return FA=FA||(async()=>{", "function faceLib(){return FA=FA||(async()=>{await window.ganeshAssets.attendance();")
    change("o.pics.map(p=>raster(pimg(p),520,520,'#ffffff')", "o.pics.map(p=>raster(pimg(p),760,760,'#ffffff',.9)")
    change("d.setFillColor(11,148,159);d.rect(0,0,W,26,'F');d.setFillColor(10,59,65);d.rect(0,26,W,1.4,'F')",
           "d.setFillColor(10,59,65);d.rect(0,0,W,26,'F');d.setFillColor(32,178,170);d.rect(0,26,W,1.4,'F')")

    start = source.index("const custF=")
    end = source.index("\nACT.custo=", start)
    fields = """const partyExtra=()=>[
 {k:'_Contact',type:'sec',l:'Contact details'},
 {k:'contact',l:'Contact person'},{k:'altPhone',l:'Alternate phone'},
 {k:'email',l:'Email address',type:'email'},
 {k:'_Address',type:'sec',l:'Billing and delivery'},
 {k:'address',l:'Billing address',type:'area',full:1},
 {k:'state',l:'State'},{k:'pincode',l:'PIN code'},
 {k:'shipping',l:'Delivery address',type:'area',full:1},
 {k:'_Accounts',type:'sec',l:'Tax and payment details'},
 {k:'gstin',l:'GSTIN'},{k:'pan',l:'PAN'},
 {k:'creditDays',l:'Credit days',type:'number',step:1},
 {k:'creditLimit',l:'Credit limit (₹)',type:'number'},
 {k:'notes',l:'Notes',type:'area',full:1}
];
const custF=[{k:'name',l:'Customer or business name',req:1},
 {k:'phone',l:'Mobile number',req:1,attr:'pattern="\\\\d{10}" maxlength="10" inputmode="numeric"'},
 {k:'type',l:'Customer type',type:'select',m:'ctype'},
 {k:'city',l:'Area or city',ph:'Not set',type:'select',m:'area'},...partyExtra()
];"""
    source = source[:start] + fields + source[end:]
    start = source.index("ACT.editVend=id=>")
    end = source.index("\nACT.newBill=", start)
    source = source[:start] + """ACT.editVend=id=>{need('vendorpay','w');form(id?'Edit vendor':'Add vendor',[
 {k:'name',l:'Vendor or business name',req:1},
 {k:'phone',l:'Mobile number',attr:'pattern="\\\\d{10}" maxlength="10" inputmode="numeric"'},
 {k:'supplies',l:'What they supply',ph:'Not set',type:'select',m:'supplies'},
 {k:'city',l:'Area or city',ph:'Not set',type:'select',m:'area'},
 ...partyExtra(),{k:'_Bank',type:'sec',l:'Bank details'},{k:'bankName',l:'Bank name'},{k:'accountNo',l:'Account number'},
 {k:'ifsc',l:'IFSC'},{k:'upi',l:'UPI ID'}
 ],id?vend(id):{},v=>{id?DB.upd('vendors',id,v):DB.add('vendors',v);return'Vendor saved'})};""" + source[end:]
    change("customers:[{l:'Customer',k:'name',h:r=>`<b class=\"b\">${esc(r.name)}</b>`},{l:'Mobile',k:'phone'},{l:'Type',k:'type'},{l:'Area',k:'city'}]",
           "customers:[{l:'Customer',k:'name',h:r=>lk(r.name,'partyV','customers|'+r.id)},{l:'Mobile',k:'phone'},{l:'Email',k:'email'},{l:'GSTIN',k:'gstin'},{l:'Type',k:'type'},{l:'Area',k:'city'}]")
    change("vendors:[{l:'Vendor',k:'name',h:r=>`<b class=\"b\">${esc(r.name)}</b>`},{l:'Mobile',k:'phone'},{l:'Supplies',v:r=>r.supplies||''}]",
           "vendors:[{l:'Vendor',k:'name',h:r=>lk(r.name,'partyV','vendors|'+r.id)},{l:'Mobile',k:'phone'},{l:'Email',k:'email'},{l:'GSTIN',k:'gstin'},{l:'Supplies',v:r=>r.supplies||''}]")
    marker = "const MR={"
    change(marker, """ACT.partyV=a=>{const [col,id]=a.split('|');if(!['customers','vendors'].includes(col))return;
 need(col==='customers'?'payments':'vendorpay','r');const r=DB.get(col,id);if(!r)return;
 drawer(()=>({t:r.name,b:kv([['Mobile',r.phone],['Contact person',r.contact],['Alternate phone',r.altPhone],
 ['Email',r.email],['Type',r.type||r.supplies],['Area',r.city],['Billing address',r.address],
 ['State',r.state],['PIN code',r.pincode],['Delivery address',r.shipping],['GSTIN',r.gstin],['PAN',r.pan],
 ['Credit days',r.creditDays],['Credit limit',r.creditLimit?inr(r.creditLimit):''],
 ['Bank',r.bankName],['Account number',r.accountNo],['IFSC',r.ifsc],['UPI',r.upi],['Notes',r.notes]]),
 f:w(col==='customers'?'payments':'vendorpay',btn('Edit details',col==='customers'?'editCust':'editVend',id,'p','edit'))}));};
const MR={""")
    start = source.index("ACT.editTr=id=>")
    end = source.index("\nACT.newFr=", start)
    source = source[:start] + """ACT.editTr=id=>{need('freight','w');form(id?'Edit transporter':'Add transporter',[
 {k:'name',l:'Transport company',req:1},{k:'contact',l:'Contact person'},
 {k:'phone',l:'Mobile number'},{k:'altPhone',l:'Alternate phone'},
 {k:'email',l:'Email address',type:'email'},{k:'gstin',l:'GSTIN'},
 {k:'_route',type:'sec',l:'Transport details'},{k:'route',l:'Route',full:1},
 {k:'address',l:'Office address',type:'area',full:1},{k:'notes',l:'Notes',type:'area',full:1}
 ],id?trn(id):{},v=>{id?DB.upd('transporters',id,v):DB.add('transporters',v);return'Transporter saved'})};""" + source[end:]
    tally = root / "public/legacy/tcc-src.txt"
    html = tally.read_text(encoding="utf8")
    html = html.replace("BL=[8,118,128]", "BL=[16,62,73]")
    html = html.replace("doc.rect(0,0,W,46,'F');", "doc.rect(0,0,W,46,'F');doc.setFillColor(32,178,170);doc.rect(0,46,W,2,'F');")
    tally.write_text(html, encoding="utf8")
    return source

if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    app = root / "public/legacy/app.js"
    app.write_text(modernize(root, app.read_text(encoding="utf8")), encoding="utf8")
