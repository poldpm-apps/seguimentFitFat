/**
 * El cos — EL RESUM PER AL WIDGET
 *
 * El widget del mòbil no pot fer servir la clau de l'app: aquella també deixa
 * escriure. Té la seva, que només serveix per a una cosa: llegir aquest resum.
 *
 *   enllacWidget()   → a l'editor: escriu l'enllaç al registre. Es pot repetir;
 *                      sempre és el mateix.
 *
 * Per anul·lar un enllaç, esborra la propietat CLAU_WIDGET i torna a executar
 * enllacWidget(): el vell deixa de respondre de seguida.
 */

var PROP_CLAU_WIDGET = 'CLAU_WIDGET';

/** NO TORNA RES, a posta: l'enllaç només ha de sortir al registre de l'editor. */
function enllacWidget() {
  var props = PropertiesService.getScriptProperties();
  var clau = props.getProperty(PROP_CLAU_WIDGET);
  if (!clau) {
    clau = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty(PROP_CLAU_WIDGET, clau);
  }
  var adreca = typeof URL_APP === 'string' && /\/exec$/.test(URL_APP)
    ? URL_APP : 'ENGANXA_AQUÍ_L_ADREÇA_QUE_ACABA_EN_/exec';
  Logger.log('L\'enllaç del widget (només deixa llegir el resum):\n\n' +
             adreca + '?resum=' + clau + '\n');
}

/** El que respon l'enllaç. Sense la clau bona, no obre ni el full. */
function respostaWidget_(clau) {
  var bona = PropertiesService.getScriptProperties().getProperty(PROP_CLAU_WIDGET);
  if (!bona || !clausIguals_(String(clau || ''), bona)) return { ok: false };
  try {
    return dadesWidget_();
  } catch (err) {
    Log.error('widget', err);
    return { ok: false };
  }
}

/** La setmana d'entrenaments i quan toca el control. Ni pes, ni mides, ni fotos. */
function dadesWidget_() {
  var p = Entrenaments.pantalla();
  var e = Seguiment.estat();
  var passos = p.setmana.passos;

  return {
    ok: true,
    dilluns: p.dilluns,
    kmE: p.setmana.kmEsforc,
    minuts: p.setmana.minuts,
    kmPeu: p.setmana.kmPeu,
    kmBici: p.setmana.kmBici,
    sessions: p.setmana.sessions,
    desnivell: Math.round(p.setmana.desnivell),
    passos: passos && passos.mitjana ? Math.round(passos.mitjana) : null,
    setmanes: p.corba.map(function (s) { return s.kmEsforc; }),
    setmanesMin: p.corba.map(function (s) { return s.minuts; }),
    setmanesPeu: p.corba.map(function (s) { return s.kmPeu; }),
    setmanesBici: p.corba.map(function (s) { return s.kmBici; }),
    control: Utils.sumaDies(p.dilluns, e.dia - 1 + (e.fetAquestaSetmana ? 7 : 0)),
    controlPendent: e.pendent
  };
}
