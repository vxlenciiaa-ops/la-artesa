import { useEffect } from 'react'
import { supabase } from './lib/supabase'

export default function PruebaSupabase() {
  useEffect(() => {
    async function comprobarConexion() {
      const { data, error } = await supabase
        .from('categories')
        .select('id')
        .limit(1)

      if (error) {
        console.error('Error de Supabase:', error.message)
      } else {
        console.log('¡Conexión correcta con Supabase!', data)
      }
    }

    comprobarConexion()
  }, [])

  return null
}
