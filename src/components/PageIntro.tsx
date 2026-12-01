type Props = { eyebrow?: string; title: string; text?: string };

export default function PageIntro({ eyebrow = "LA ARTESA", title, text }: Props) {
  return (
    <div className="page-intro">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </div>
  );
}
