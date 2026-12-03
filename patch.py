import re

# --- app/api/pos/route.js : catalogue dynamique (produits du gérant) ---
p = '/home/user/catalog/app/api/pos/route.js'
s = open(p).read()
old_get = '"sales":*[_type=="fiposSale" && owner=="${owner}"]|order(createdAt desc)[0...200]${projection}}'
new_get = '"sales":*[_type=="fiposSale" && owner=="${owner}"]|order(createdAt desc)[0...200]${projection},"customs":*[_type=="fiposProduct" && owner=="${owner}" && active==true]{_id,name,cents,category}}'
assert old_get in s
s = s.replace(old_get, new_get)
old_out = 'return out({...result,catalogue,day:day()});'
new_out = 'return out({...result,catalogue:[...catalogue.map(c=>({...c})),...result.customs.map(c=>({id:c._id.replace("fipos-product-",""),name:c.name,cents:c.cents,category:c.category,custom:true,_rev:c._rev}))],day:day()});'
assert old_out in s
s = s.replace(old_out, new_out)
old_line = "const lines=[];for(const [id,quantity] of Object.entries(data.items)){const p=catalogue.find(x=>x.id===id);"
new_line = "const {result:customs}=await query(`*[_type==\"fiposProduct\" && owner==\"${owner}\" && active==true]{_id,name,cents}`);\n  const all=[...catalogue,...customs.map(c=>({id:c._id.replace(\"fipos-product-\",\"\"),name:c.name,cents:c.cents}))];\n  const lines=[];for(const [id,quantity] of Object.entries(data.items)){const p=all.find(x=>x.id===id);"
assert old_line in s
s = s.replace(old_line, new_line)
open(p, 'w').write(s)

# --- components/CashRegister.js : onglet Produits = gestion du catalogue ---
c = '/home/user/catalog/components/CashRegister.js'
s = open(c).read()
old_tab = "{(tab==='Caisse'||tab==='Produits')&&<div className={tab==='Caisse'?'demo-grid':'pos-catalogue'}>"
new_tab = "{tab==='Produits'&&<ProductManager catalogue={d.catalogue} onChanged={async()=>{await load();M('Catalogue mis à jour.');}} />}\n {(tab==='Caisse')&&<div className='demo-grid'>"
assert old_tab in s, 'ancre onglet introuvable'
s = s.replace(old_tab, new_tab)
open(c, 'w').write(s)
print('patchs appliqués')
