// Lo que solo puede hacer el teléfono. La web busca self.NATIVA y funciona igual sin esto.
if (capacitorExports.Capacitor.isNativePlatform()) {
  const App = capacitorExports.registerPlugin('App'), Ajustes = capacitorExports.registerPlugin('Preferences');
  const Vela = capacitorExports.registerPlugin('KeepAwake'), Barras = capacitorExports.registerPlugin('SystemBars');
  const PREFIJO = 'kb.', CLAVE = 'bellpath';
  const propias = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIJO));

  // El sistema puede borrar lo que guarda una página, así que el plan, el diario y el idioma tienen una copia en los ajustes de la app.
  let lista = false;
  self.NATIVA = {
    copiar() {
      if (!lista) return;
      Ajustes.set({ key: CLAVE, value: JSON.stringify(Object.fromEntries(propias().map((k) => [k, localStorage.getItem(k)]))) }).catch(() => {});
    },
    // La pantalla no se apaga en medio de una sesión: la persona tiene las manos ocupadas.
    pantalla(si) { (si ? Vela.keepAwake() : Vela.allowSleep()).catch(() => {}); },
    // La barra de abajo de Android queda sobre el panel, que cambia de color con la pesa.
    barra(oscuro) { Barras.setStyle({ style: oscuro ? 'DARK' : 'LIGHT', bar: 'NavigationBar' }).catch(() => {}); },
  };
  (async () => {
    const { value } = await Ajustes.get({ key: CLAVE });
    if (value && !propias().length) {
      for (const [k, v] of Object.entries(JSON.parse(value))) localStorage.setItem(k, v);
      if (propias().length) { location.reload(); return; }
    }
    lista = true; self.NATIVA.copiar();
  })().catch(() => { lista = true; });

  App.addListener('backButton', ({ canGoBack }) => { if (canGoBack) history.back(); else App.minimizeApp(); });
}
