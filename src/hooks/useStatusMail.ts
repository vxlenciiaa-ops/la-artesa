import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { ORDER_STATUSES, getStatusLabel } from "../utils/adminStatus";

const test = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/,"") === "https://nqjjytqjrwqertoxuypw.supabase.co";

// Solo se solicita el procesamiento. La función comprueba el rol y lee el estado guardado.
export function useStatusMail() {
  const [notice,setNotice] = useState("");
  const sequence = useRef(0);
  const process = useCallback(async (order?: {id:string;order_number:string},status?:string)=>{
    if (!test) return;
    const current = order ? ++sequence.current : sequence.current;
    const prefix = order ? order.order_number+" · "+getStatusLabel(status ?? "",ORDER_STATUSES)+" guardado. " : "";
    if(order) setNotice(prefix+"Enviando aviso de prueba…");
    let result = "error";
    try {
      const {data,error} = await supabase.functions.invoke("order-status-email",{body:{order_id:order?.id ?? null}});
      if (!error) result=data?.mail;
    } catch { /* No repetir la modificación del pedido si falla el correo. */ }
    if (current!==sequence.current) return;
    if(result==="accepted") setNotice(prefix+"Aviso de estado aceptado por Resend (TEST).");
    else if(result==="empty") {
      if(order) setNotice(prefix+"Sin avisos listos para procesar.");
    } else {
      setNotice(prefix+"Envío sin confirmar. Revisa la cola de TEST antes de repetir ninguna acción.");
    }
  },[]);
  useEffect(()=>{
    if(!test) return;
    const poll=()=>{ if(document.visibilityState==="visible") void process(); };
    poll();
    const timer=window.setInterval(poll,120000);
    document.addEventListener("visibilitychange",poll);
    return ()=>{
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange",poll);
    };
  },[process]);
  return {notice,sendStatus:process};
}
