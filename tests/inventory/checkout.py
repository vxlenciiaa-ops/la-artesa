"""Tras check.py y checkout_fixture.sql, solo en una base local desechable."""
import psycopg as pg, uuid, json, threading
from concurrent.futures import ThreadPoolExecutor
db=pg.connect(autocommit=True)
def one(query,*args):
 return db.execute(query,args).fetchone()[0]
ids=sorted([uuid.uuid4(),uuid.uuid4()])
for vid in ids:
 db.execute("insert into product_variants(id,product_id,name,price,active) select %s,id,'QA',10,true from products limit 1",(vid,))
 db.execute("insert into artesa_stock.units values(%s,10,false,1)",(vid,))
customer={k:'QA' for k in ['name','email','phone','address','postalCode','province','city']}
def item(i,n):return dict(variant_id=str(ids[i]),quantity=n,unit_price=0)
def submit(items,key=None,role='service_role',gate=None):
 with pg.connect() as c:
  assert role in ('anon','authenticated','service_role')
  c.execute('set role '+role)
  if gate:gate.wait(timeout=5)
  try:
   return c.execute('select artesa_create_order(%s,%s,%s,%s,%s)',(key or uuid.uuid4(),'QA-'+str(uuid.uuid4()),'a'*64,json.dumps(customer),json.dumps(items))).fetchone()[0]
  except pg.Error as e:
   c.rollback()
   if e.sqlstate not in ['LA409','LA410','LA412','LA400','42501']: raise
   return e.sqlstate
def counts():
 return [one('select count(*) from '+t) for t in ['orders','order_items','order_status_history','artesa_stock.holds','artesa_stock.requests']]
before=counts()
for role in ['anon','authenticated']:assert submit([item(0,1)],role=role)=='42501'
assert submit([item(0,1),item(1,11)])=='LA410'
assert submit([item(0,1),item(0,1)])=='LA400'
assert submit([item(0,1.5)])=='LA400'
assert submit([dict(item(0,1),expected_price=1)])=='LA412'
assert counts()==before
print('OK · RPC restringido, líneas repetidas, precio cambiado y reversión de pedido, historial, líneas y reservas')
key=uuid.uuid4()
n=submit([item(0,6)],key)
assert one('select total from orders where order_number=%s',n)==60
assert submit([item(0,6)],key)=='LA409'
assert counts()==[v+1 for v in before]
print('OK · reintento sin duplicado, precio del servidor y envío desde 60 EUR')
n=submit([item(0,3)])
assert str(one('select total from orders where order_number=%s',n))=='35.90'
print('OK · envío por debajo del umbral')
before=counts()
gate=threading.Barrier(2)
with ThreadPoolExecutor(2) as pool:
 results=list(pool.map(lambda i:submit([item(0,1)],gate=gate),range(2)))
assert results.count('LA410')==1 and counts()==[v+1 for v in before]
print('OK · dos pedidos simultáneos para una pieza, solo uno confirmado en la base')
