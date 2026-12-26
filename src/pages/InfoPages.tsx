import { enabled, labels, useContent, usePhoto, type Entry } from "../lib/content";
import { supabase } from "../lib/supabase";
import { usePageMeta } from "../hooks/usePageMeta";
import { useState } from "react";
import { Link } from "react-router-dom";
import PageIntro from "../components/PageIntro";

function StoryBlock({ entry }: {entry: Entry}) {
  const img = usePhoto(entry.image_path);
  return <section className="story-block">
    {img && <img loading="lazy" src={img} alt={entry.alt} />}
    <div><span className="eyebrow">{labels[entry.kind]}</span>
      <h2>{entry.title}</h2><p>{entry.body}</p></div>
  </section>;
}

function DynamicAbout() {
  const { rows,loading,error } = useContent();
  const sections = ["historia","equipo","obrador"].flatMap(kind=>rows.filter(r=>r.kind===kind));
  return <main className="info-page about-page">
    <PageIntro eyebrow="LA ARTESA" title="Quiénes somos" />
    {loading ? <p>Cargando…</p> : error ? <p role="alert">No se pudo cargar la información.</p> :
      sections.map(entry=><StoryBlock key={entry.id} entry={entry} />)}
    <Link className="text-link" to="/catalogo">Pasea por la despensa →</Link>
  </main>;
}

export function AboutPage() {
  usePageMeta({ title: "Quiénes somos | La Artesa", description: "Conoce la historia, los valores y la propuesta de La Artesa." });
  if (enabled) return <DynamicAbout />;
  return (
    <main className="info-page about-page">
      <PageIntro eyebrow="NUESTRA HISTORIA" title="El sabor de las cosas hechas con tiempo" text="La Artesa nace de una idea sencilla: volver a disfrutar de los sabores auténticos y de las historias que hay detrás de cada producto." />
      <div className="about-feature"><img src="/images/hero-embutidos-la-artesa.jpg" alt="" /><div><span className="eyebrow light-eyebrow">OFICIO Y ORIGEN</span><h2>Una buena receta<br />empieza en la tierra.</h2></div></div>
      <div className="about-copy"><div><span className="eyebrow">LO QUE NOS MUEVE</span><h2>Menos prisa.<br />Más verdad.</h2></div><div><p>Nos gustan las cosas que tienen nombre propio: las manos que elaboran, el pueblo donde se curan y la receta que alguien guarda con cariño. Por eso reunimos en nuestra despensa productos de pequeños productores españoles que comparten esa forma de entender el oficio.</p><p>La Artesa es, por ahora, una tienda de demostración. Los productos, precios e historias que ves son ficticios y están aquí para enseñar cómo podría sentirse una tienda dedicada a los sabores de siempre.</p><Link to="/catalogo" className="text-link">Pasea por la despensa <span>→</span></Link></div></div>
      <div className="values-row"><div><span>01</span><h3>Origen</h3><p>Creemos que saber de dónde viene algo lo hace saber mejor.</p></div><div><span>02</span><h3>Oficio</h3><p>Celebramos a quienes siguen haciendo las cosas con sus manos.</p></div><div><span>03</span><h3>Mesa</h3><p>Porque el mejor sabor siempre es el que se comparte.</p></div></div>
    </main>
  );
}

const faqs = [
  { question: "¿Los productos y precios son reales?", answer: "No. Esta web es una demostración visual y funcional. Los productos, precios, orígenes y disponibilidad son ficticios." },
  { question: "¿Puedo completar una compra?", answer: "Al confirmar se registra un pedido de prueba pendiente de pago. No se realiza ningún cobro ni envío. Usa solo datos ficticios." },
  { question: "¿A qué lugares se realizan envíos?", answer: "La tienda está planteada para ofrecer envíos a toda España. Las condiciones para cada zona tendrían que definirse antes de ponerla en marcha. Esta demostración no prepara ni envía paquetes." },
  { question: "¿Cuánto cuesta el envío?", answer: "En esta demostración, el envío aparece como 5,90 € y es gratuito a partir de 60 €. Son importes ficticios y no representan tarifas reales." },
  { question: "¿Cómo se conservan los embutidos?", answer: "Las indicaciones de conservación variarían según cada producto. En una tienda real, la ficha incluiría recomendaciones verificadas por el productor." },
  { question: "¿Cómo puedo contactar con La Artesa?", answer: "Puedes probar el formulario de contacto, que confirma visualmente el envío pero no transmite ni almacena los datos." },
];

export function FaqPage() {
  usePageMeta({ title: "Preguntas frecuentes | La Artesa", description: "Consulta respuestas sobre el funcionamiento de la tienda de La Artesa." });
  const {rows,loading,error} = useContent();
  const [open,setOpen] = useState<string | null>(null);
  const items = enabled ? rows.filter(r=>r.kind==="faq") :
    faqs.map(f=>({ id:f.question,topic:"",title:f.question,body:f.answer }));
  const topics = [...new Set(items.map(item=>item.topic))];
  return (
    <main className="info-page faq-page">
      <PageIntro eyebrow="AQUÍ ESTAMOS" title="Preguntas frecuentes" text="Te contamos cómo funciona esta pequeña despensa de demostración." />
      <div className="faq-layout"><aside><span className="faq-aside-mark">❧</span><h2>¿Te queda alguna duda?</h2><p>Estamos aquí para ayudarte a encontrar tu sitio en la mesa.</p><Link className="text-link" to="/contacto">Escríbenos <span>→</span></Link></aside>
        <div className="faq-list">
          {loading && <p>Cargando…</p>}
          {error && <p role="alert">No se pudieron cargar las preguntas.</p>}
          {topics.map(topic=><section key={topic}>
            {topic && <h2>{topic}</h2>}
            {items.filter(item=>item.topic===topic).map(item=><div className={`faq-item ${open===item.id?"is-open":""}`} key={item.id}>
              <button aria-expanded={open===item.id} onClick={()=>setOpen(open===item.id ? null : item.id)}>
                <span>{item.title}</span><i aria-hidden="true">{open===item.id?"−":"+"}</i></button>
              {open===item.id && <p>{item.body}</p>}
            </div>)}
          </section>)}
        </div>
      </div>
    </main>
  );
}

export function ShippingPage() {
  usePageMeta({ title: "Envíos | La Artesa", description: "Consulta la información disponible sobre las condiciones de envío de La Artesa." });
  return (
    <main className="info-page shipping-page">
      <PageIntro eyebrow="DE NUESTRA MESA A LA TUYA" title="Envíos con todo el cuidado" text="Así funcionaría el viaje de una buena selección hasta tu casa." />
      <div className="shipping-banner"><span>España · cobertura prevista</span><h2>El camino hasta tu mesa<br />también importa.</h2><p>Información orientativa para una tienda de demostración.</p></div>
      <div className="shipping-cards"><article><span>01</span><h3>Preparación</h3><p>Cada pedido se prepararía con cuidado, revisando cada pieza antes de salir de nuestra despensa.</p></article><article><span>02</span><h3>Envío</h3><p>La referencia de 2–4 días laborables se aplicaría a península. Plazos para islas, Ceuta y Melilla pendientes de definir.</p></article><article><span>03</span><h3>En tu mesa</h3><p>Los pedidos superiores a 60 € mostrarían envío gratuito; para el resto, 5,90 €. Tarifas ficticias para península.</p></article></div>
      <div className="shipping-footnote"><span>✳</span><p><strong>Ten en cuenta:</strong> La cobertura prevista es toda España; las condiciones para Baleares, Canarias, Ceuta y Melilla aún tendrían que concretarse. La Artesa es una tienda de demostración: no se preparan ni se envían pedidos y los plazos y precios son ficticios.</p></div>
    </main>
  );
}

export function ContactPage() {
  usePageMeta({ title: "Contacto | La Artesa", description: "Consulta la página de contacto de La Artesa." });
  const [sent, setSent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!enabled) {setSent(true);return;}
    const form = new FormData(event.currentTarget);
    const field = (name:string)=>String(form.get(name) ?? "").trim();
    setError("");
    if (!field("sender") || !field("message")) {setError("Revisa el nombre y el mensaje.");return;}
    setBusy(true);
    try {
      const result = await supabase.rpc("artesa_contact",{
        p_sender:field("sender"),p_email:field("email"),p_topic:field("topic"),p_message:field("message"),
      });
      if(result.error)throw result.error;
      if(result.data===true)setSent(true);
      else setError("Demasiados intentos. Espera 15 minutos antes de volver a escribir.");
    } catch {setError("No pudimos confirmar el envío. Conservamos el texto para que puedas reintentarlo.");}
    finally {setBusy(false);}
  }
  return (
    <main className="info-page contact-page">
      <PageIntro eyebrow="AQUÍ ESTAMOS" title="Hablemos alrededor de la mesa" text="Una pregunta, una sugerencia o simplemente un saludo: nos encantará leerte." />
      <div className="contact-layout"><aside className="contact-aside"><span className="eyebrow light-eyebrow">LA ARTESA TE ESCUCHA</span><h2>Todo sabe mejor<br />cuando se comparte.</h2><p>{enabled ? "Espacio de pruebas. Utiliza solo datos ficticios." : "En esta demostración, el formulario no envía ni almacena información."}</p><div className="contact-decoration">❧</div></aside>
        {sent ? <div className="contact-success"><span>✓</span><h2>Gracias por escribirnos</h2><p>{enabled ? "Mensaje guardado en la bandeja privada de pruebas." : "En esta demostración no se guardan mensajes."}</p><button className="text-link" onClick={() => setSent(false)}>Enviar otro mensaje <span>→</span></button></div> :
          <form className="contact-form" onSubmit={send}>
            <label className="form-field"><span>Tu nombre *</span><input required name="sender" maxLength={100} autoComplete="off" /></label>
            <label className="form-field"><span>Correo electrónico *</span><input required name="email" maxLength={254} type="email" autoComplete="off" /></label>
            <label className="form-field"><span>¿En qué podemos ayudarte? *</span><select name="topic" defaultValue="" required><option value="" disabled>Elige un tema</option><option>Productos</option><option>Envíos</option><option>Pedidos</option><option>Otro asunto</option></select></label>
            <label className="form-field"><span>Tu mensaje *</span><textarea name="message" maxLength={3000} rows={5} required /></label>
            <small>{enabled ? "El mensaje se guardará en la bandeja privada. No incluyas datos personales reales ni códigos de seguimiento." : "Formulario de demostración. No se envían ni guardan tus datos."}</small>
            {error && <p role="alert" className="checkout-error">{error}</p>}
            <button className="button button-dark" type="submit" disabled={busy}>{busy ? "Enviando…" : "Enviar mensaje →"}</button>
          </form>}
      </div>
    </main>
  );
}
