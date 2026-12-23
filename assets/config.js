// Datos públicos del sitio. La clave de Supabase es la publicable: el acceso lo controlan las reglas de la base.
(function (raiz) {
  const c = {
    SUPABASE_URL: 'https://zmdaauzdocsssirlqmsk.supabase.co',
    SUPABASE_KEY: 'sb_publishable_UPOOvw7vSCaoBBF3FBCmuA_tuaZUZeN',
    WHATSAPP: '56981298771',
    TELEFONO: '+56 9 8129 8771',
    // Se muestra en el sitio solo cuando tiene valor. Completar cuando exista contacto@gvinversora.com.
    CORREO: ''
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = c
  else raiz.GV_CONFIG = c
})(typeof window !== 'undefined' ? window : globalThis)
