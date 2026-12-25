"""Ejecutar solo en el esquema de prueba desechable con psycopg y fixture.sql."""
import psycopg as pg
import uuid, threading, json
from concurrent.futures import ThreadPoolExecutor
db=pg.connect(autocommit=True)
def one(query,*args):
 return db.execute(query,args).fetchone()[0]
def rejected(query,*args):
 try: db.execute(query,args)
 except pg.Error: return
 raise AssertionError(query)
uid=uuid.uuid4()
one("select set_config('fixture.uid',%s,false)",str(uid))
cat=one('insert into categories(active) values(true) returning id')
db.execute("set role anon")
rejected("select * from public.artesa_inventory()")
rejected("select * from artesa_stock.units")
db.execute("set role authenticated")
rejected("select * from public.artesa_inventory()")
db.execute('reset role')
db.execute("insert into staff_members values (%s,'admin',true)",(uid,))
print("OK · acceso anónimo y usuario sin permisos rechazados")
info=dict(name='QA',slug='qa',category_id=str(cat),active=True)
fmt=dict(name='QA',physical=1,revision=0,active=True,soon=False,price=1)
save='select public.artesa_save_product(%s,%s,%s)'
db.execute("set role authenticated")
pid=one(save,None,json.dumps(info),json.dumps([fmt]))
assert one("select physical from public.artesa_inventory()")==1
db.execute("reset role")
vid=one("select id from product_variants")
fmt.update(id=str(vid),revision=1)
def available():
 return one("select available from public.artesa_available(array[%s])",vid)
def physical():
 return one("select physical from public.artesa_inventory()")
def order():
 return one("insert into orders default values returning id")
line="insert into order_items(order_id,variant_id,quantity) values(%s,%s,1)"
gate=threading.Barrier(2)
def buyer(oid):
 with pg.connect() as c:
  gate.wait(timeout=5)
  try:
   c.execute(line,(oid,vid))
   c.commit()
   return oid
  except pg.errors.RaiseException as ex:
   assert 'suficientes' in str(ex)
   c.rollback()
with ThreadPoolExecutor(2) as pool:
 winners=list(filter(bool,pool.map(buyer,[order(),order()])))
assert len(winners)==1 and available()==0 and physical()==1
oid=winners[0]
print("OK · dos transacciones simultáneas, una única reserva para la última pieza")
rejected(save,pid,json.dumps(info),json.dumps([dict(fmt,physical=0,reason="QA")]))
db.execute("update orders set status='cancelled' where id=%s",(oid,))
assert available()==1
oid=order()
db.execute(line,(oid,vid))
db.execute("update artesa_stock.holds set expires=now()-interval '1 minute' where order_id=%s",(oid,))
assert available()==1
nextid=order()
db.execute(line,(nextid,vid))
rejected("update orders set payment_status='paid' where id=%s",oid)
db.execute("update orders set payment_status='paid' where id=%s",(nextid,))
assert physical()==1 and available()==0
for _ in range(2): db.execute("update orders set status='preparing' where id=%s",(nextid,))
assert physical()==0 and available()==0
assert one('select count(*) from artesa_stock.movements where delta=-1')==1
print('OK · cancelación, caducidad, pago tardío y descuento único al preparar')
rejected(save,pid,json.dumps(dict(info,name='No')),json.dumps([fmt]))
assert one('select name from products')=='QA'
fmt.update(revision=2,physical=11,reason='QA',soon=True)
one(save,pid,json.dumps(info),json.dumps([fmt]))
assert available()==0 and physical()==11
rejected(line,order(),vid)
fmt.update(revision=3,soon=False)
one(save,pid,json.dumps(info),json.dumps([fmt]))
assert available()==11
print('OK · revisión obsoleta rechazada, ajustes, historial y Próximamente')

oid=order()
db.execute(line,(oid,vid))
rejected("update orders set status='shipped' where id=%s",oid)
db.execute("update orders set status='preparing' where id=%s",(oid,))
assert physical()==11 and available()==10
db.execute("update orders set payment_status='paid' where id=%s",(oid,))
assert physical()==10 and available()==10
db.execute("update orders set payment_status='refunded' where id=%s",(oid,))
assert physical()==10
print("OK · preparación antes del pago, sin reposición automática al reembolsar")
oid=order()
try:
 with db.transaction():
  db.execute(line,(oid,vid))
  db.execute("insert into order_items(order_id,variant_id,quantity) values(%s,%s,10)",(oid,vid))
except pg.errors.RaiseException: pass
else: raise AssertionError("El segundo artículo supera las existencias")
assert available()==10
print("OK · reversión conjunta de líneas cuando falta stock dentro de una transacción")
for qty in ('0.500', '1.500', '2.001', 'NaN'):
 try:
  db.execute('insert into order_items(order_id,variant_id,quantity) values(%s,%s,%s)',(oid,vid,qty))
 except pg.errors.RaiseException as ex:
  assert 'entero de piezas' in str(ex)
 else: raise AssertionError(qty)
assert available()==10
db.execute("insert into order_items(order_id,variant_id,quantity) values(%s,%s,2.000)",(oid,vid))
assert available()==8 and physical()==10
print("OK · numeric(10,3) admite 2.000 piezas y rechaza fracciones y NaN sin reservarlas")
