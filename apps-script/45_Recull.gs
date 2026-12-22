/**
 * EL RECULL — els entrenaments entren sols.
 *
 * PER QUÈ. Si en Pol ha d'apuntar gaires coses, se n'oblida. Cada hora això
 * va a buscar el que ha fet i ho posa al full, sense que hagi d'obrir res:
 *
 *   Intervals.icu  → les sortides i els passos del rellotge (Huawei)
 *   Gravl          → les sessions de força
 *
 * PER QUÈ NO STRAVA, que és on ho té tot junt. Les seves condicions no deixen
 * guardar les dades més de set dies ni passar-les a una IA, i aquesta app fa
 * les dues coses. Per això es va a les fonts que omplen Strava.
 *
 * LES CLAUS són a Propietats de l'script: `INTERVALS_CLAU` i `GRAVL_CLAU`.
 * Sense una de les dues, aquella font se salta i l'altra funciona igual.
 *
 * TRES REGLES
 *   1. El que ja ha entrat no es torna a tocar: si l'has corregit a mà, mana
 *      la teva correcció. I si l'has esborrat, no torna.
 *   2. El que ja havies apuntat a mà o amb una captura no es duplica: la fila
 *      s'aprofita i només se li omplen els buits.
 *   3. Res no falla callant: si una font fa un dia que no respon, avisa.
 */

var PROP_INTERVALS = 'INTERVALS_CLAU';
var PROP_GRAVL = 'GRAVL_CLAU';

var Recull = (function () {

  var DIES = 14;            // quants dies enrere es mira cada vegada
  var MAX_PAGINES = 10;

  function props_() { return PropertiesService.getScriptProperties(); }

  function demana_(font, url, autoritzacio) {
    var r = UrlFetchApp.fetch(url, {
      headers: { Authorization: autoritzacio, Accept: 'application/json' },
      muteHttpExceptions: true
    });
    var codi = r.getResponseCode();
    if (codi === 401 || codi === 403) {
      throw new Error(font + ' no accepta la clau (' + codi + '). Pot ser que hagi caducat: crea\'n una de nova.');
    }
    if (codi !== 200) throw new Error(font + ' ha respost ' + codi + '.');
    var dades = Utils.desJson(r.getContentText(), null);
    if (dades === null) throw new Error(font + ' ha respost una cosa que no s\'entén.');
    return dades;
  }

  function rodo_(v, dec) {
    if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return null;
    var f = Math.pow(10, dec || 0);
    return Math.round(Number(v) * f) / f;
  }

  // ------------------------------------------------------------ Intervals.icu
  var A_PEU = ['Run', 'TrailRun', 'VirtualRun', 'Hike', 'Walk', 'Snowshoe'];
  var DE_FORCA = ['WeightTraining', 'Crossfit'];

  function autIntervals_(clau) {
    return 'Basic ' + Utilities.base64Encode('API_KEY:' + clau);
  }

  /** Una activitat d'Intervals, com una fila nostra. Null si no es pot llegir. */
  function deIntervals_(a) {
    /* Les que venen de Strava arriben buides, només amb l'identificador. */
    if (!a || !a.id || !a.type || !a.start_date_local) return null;
    var peu = A_PEU.indexOf(a.type) !== -1;
    var km = a.distance ? rodo_(a.distance / 1000, 2) : null;
    var des = rodo_(a.total_elevation_gain);
    var segons = a.moving_time || a.elapsed_time;
    return {
      origen: 'intervals:' + a.id,
      data: String(a.start_date_local).slice(0, 10),
      mena: peu ? 'trail' : (DE_FORCA.indexOf(a.type) !== -1 ? 'forca' : 'altre'),
      titol: Utils.talla(String(a.name || a.type).trim(), 80),
      /* EL KM-ESFORÇ ÉS D'ANAR A PEU. Quaranta quilòmetres en bicicleta no en
         són quaranta de córrer: els d'altres esports van a les notes. */
      km: peu ? km : null,
      desnivell: peu ? des : null,
      minuts: segons ? rodo_(segons / 60) : null,
      kcal: rodo_(a.calories),
      pulsacions: rodo_(a.average_heartrate),
      notes: !peu && km ? String(km).replace('.', ',') + ' km' + (des ? ' i ' + des + ' m de desnivell' : '') : ''
    };
  }

  function sortides_(clau, desde, fins) {
    var l = demana_('Intervals.icu', 'https://intervals.icu/api/v1/athlete/0/activities?oldest=' +
                    desde + '&newest=' + fins, autIntervals_(clau));
    return (l || []).map(deIntervals_).filter(Boolean);
  }

  /** Els passos de cada dia: {'2026-12-21': 8123}. */
  function passosPerDia_(clau, desde, fins) {
    var l = demana_('Intervals.icu', 'https://intervals.icu/api/v1/athlete/0/wellness?oldest=' +
                    desde + '&newest=' + fins, autIntervals_(clau));
    var m = {};
    (l || []).forEach(function (d) {
      var n = rodo_(d && d.steps);
      if (d && d.id && n) m[String(d.id)] = n;
    });
    return m;
  }

  // -------------------------------------------------------------------- Gravl
  function forca_(clau, desde, fins) {
    var tot = [], pagina = 1, r;
    do {
      /* Un dia de marge a cada banda: Gravl compta en hora universal i aquí
         mana el dia d'aquí. El que sobra es treu a sota. */
      r = demana_('Gravl', 'https://api.gravl.ai/api/v1/workouts?pageSize=100&page=' + pagina +
                  '&startDate=' + Utils.sumaDies(desde, -1) + 'T00:00:00Z' +
                  '&endDate=' + Utils.sumaDies(fins, 1) + 'T23:59:59Z', 'Bearer ' + clau);
      tot = tot.concat(r.items || []);
      pagina++;
    } while (r.hasNextPage && pagina <= MAX_PAGINES);

    return tot.filter(function (w) {
      /* «external» és el que Gravl ha importat d'una altra app: ja ve del
         rellotge per l'altra banda. */
      return w && w.id && w.startDate && w.type !== 'external';
    }).map(function (w) {
      return {
        origen: 'gravl:' + w.id,
        data: Utils.aText(new Date(w.startDate)),
        mena: 'forca',
        titol: Utils.talla(String(w.name || 'Força').trim(), 80),
        km: null, desnivell: null,
        minuts: rodo_(w.durationMinutes), kcal: rodo_(w.calories), pulsacions: null,
        notes: ''
      };
    }).filter(function (s) { return s.data >= desde && s.data <= fins; });
  }

  // ----------------------------------------------------------------- encaixar
  function buit_(v) { return v === '' || v === null || v === undefined; }

  /** És la mateixa sessió que ja havia apuntat ell, a mà o amb una captura? */
  function laMateixa_(f, s) {
    if (!buit_(f.origen) || String(f.data) !== s.data || String(f.mena) !== s.mena) return false;
    if (s.mena === 'forca') return true;
    if (!buit_(f.km) && s.km !== null) {
      return Math.abs(Number(f.km) - s.km) <= Math.max(0.3, s.km * 0.1);
    }
    if (!buit_(f.minuts) && s.minuts !== null) {
      return Math.abs(Number(f.minuts) - s.minuts) <= Math.max(5, s.minuts * 0.15);
    }
    return false;
  }

  /**
   * Què s'ha de fer amb cada sessió que arriba. No escriu res: ho diu.
   * `files` és el full tal com és, amb les esborrades incloses.
   */
  function encaixa(files, noves) {
    var vistes = {}, preses = {}, r = { noves: [], omplen: [], repetides: 0 };
    files.forEach(function (f) { if (!buit_(f.origen)) vistes[String(f.origen)] = true; });

    noves.forEach(function (s) {
      if (vistes[s.origen]) { r.repetides++; return; }

      /* LA MATEIXA FORÇA PER DUES BANDES: si algun dia la gravés també amb el
         rellotge, la de Gravl és la bona i l'altra no hi entra. */
      var font = s.origen.split(':')[0];
      if (s.mena === 'forca' && font !== 'gravl') {
        var jaHiEs = function (f) {
          return String(f.data) === s.data && String(f.origen || '').indexOf('gravl:') === 0;
        };
        if (files.some(jaHiEs) || noves.some(jaHiEs)) { r.repetides++; return; }
      }

      var seva = files.filter(function (f) { return !preses[f.id] && laMateixa_(f, s); })[0];
      vistes[s.origen] = true;
      if (!seva) { r.noves.push(s); return; }

      preses[seva.id] = true;
      var canvis = { origen: s.origen };
      ['titol', 'km', 'desnivell', 'minuts', 'kcal', 'pulsacions', 'notes'].forEach(function (c) {
        if (buit_(seva[c]) && !buit_(s[c])) canvis[c] = s[c];
      });
      r.omplen.push({ id: seva.id, canvis: canvis });
    });
    return r;
  }

  /**
   * Els passos, per setmanes. Avui no compta: el dia no s'ha acabat i faria
   * baixar la mitjana. El que hagis posat tu no es toca.
   */
  function desaPassos_(perDia) {
    var avui = Utils.avui(), ara = Entrenaments.passos(), setmanes = {}, fets = 0;
    Object.keys(perDia).forEach(function (d) {
      if (d >= avui) return;
      var dl = Utils.dillunsDe(d);
      (setmanes[dl] = setmanes[dl] || []).push(perDia[d]);
    });
    Object.keys(setmanes).forEach(function (dl) {
      var total = setmanes[dl].reduce(function (a, b) { return a + b; }, 0);
      var hi = ara[dl];
      if (hi && (hi.font !== 'auto' || hi.total === total)) return;
      Dades.desa('EntrenamentsPassos', {
        dilluns: dl, total: total, mitjana: Math.round(total / setmanes[dl].length), font: 'auto'
      }, ['dilluns'], 'pas');
      fets++;
    });
    return fets;
  }

  // ---------------------------------------------------------------- el recull
  /** Va a buscar-ho tot. No escriu res. Cada font falla pel seu compte. */
  function busca(desde, fins) {
    var p = props_(), ci = p.getProperty(PROP_INTERVALS), cg = p.getProperty(PROP_GRAVL);
    var r = { sessions: [], passos: {}, errors: {}, fonts: [] };
    function prova(nom, fn) {
      try { fn(); } catch (err) { r.errors[nom] = err.message; }
    }
    if (cg) {
      r.fonts.push('Gravl');
      prova('Gravl', function () { r.sessions = r.sessions.concat(forca_(cg, desde, fins)); });
    }
    if (ci) {
      r.fonts.push('Intervals.icu');
      prova('Intervals.icu', function () {
        r.sessions = r.sessions.concat(sortides_(ci, desde, fins));
        /* Des d'un dilluns: mitja setmana de passos no és la setmana. */
        r.passos = passosPerDia_(ci, Utils.dillunsDe(desde), fins);
      });
    }
    return r;
  }

  function fes(dies) {
    var fins = Utils.avui(), desde = Utils.sumaDies(fins, -(dies || DIES));
    var b = busca(desde, fins);
    if (!b.fonts.length) return { fonts: [], noves: 0, omplertes: 0, passos: 0, errors: {} };

    /* LLEGIR I ESCRIURE, SENSE NINGÚ AL MIG: si no, dues execucions alhora
       hi posarien la mateixa sortida dues vegades. La xarxa ja ha quedat
       fora, que és el que triga. */
    var e = ambBloqueig_(function () {
      Dades.invalida('Entrenaments');
      if (Dades.capcalera('Entrenaments').indexOf('origen') === -1) Esquema.sincronitza();
      var q = encaixa(Dades.llegeix('Entrenaments'), b.sessions);
      q.omplen.forEach(function (o) { Dades.actualitza('Entrenaments', o.id, o.canvis); });
      if (q.noves.length) {
        Dades.insereixMoltes('Entrenaments', q.noves.map(function (s) {
          var f = { font: 'auto' };
          for (var k in s) f[k] = s[k];
          return f;
        }), 'ent');
      }
      return q;
    });
    var passos = desaPassos_(b.passos);
    var r = { fonts: b.fonts, noves: e.noves.length, omplertes: e.omplen.length,
              passos: passos, errors: b.errors };
    if (r.noves || r.omplertes || r.passos) Log.info('recull', 'Entrenaments recollits', r);
    vigila_(b);
    return r;
  }

  /**
   * UN AUTOMATISME QUE FALLA CALLANT ÉS PITJOR QUE NO TENIR-LO. Una caiguda
   * d'una estona no es diu; si fa un dia que dura, s'avisa un sol cop. La clau
   * de Gravl, per exemple, caduca com a molt al cap d'un any.
   */
  function vigila_(b) {
    b.fonts.forEach(function (nom) {
      var clau = 'RECULL_FALLA_' + nom.replace(/\W/g, '').toUpperCase();
      var p = props_(), error = b.errors[nom], desde = p.getProperty(clau);
      if (!error) { if (desde) p.deleteProperty(clau); return; }
      Log.avis('recull', nom + ': ' + error);
      if (!desde) { p.setProperty(clau, String(Date.now())); return; }
      if (desde === 'avisat' || Date.now() - Number(desde) < 24 * 3600 * 1000) return;
      p.setProperty(clau, 'avisat');
      Notifica.envia('Entrenaments', 'Fa un dia que no entren sols. ' + error,
                     { url: 'entrenaments', etiqueta: 'recull' });
    });
  }

  return { busca: busca, encaixa: encaixa, fes: fes, DIES: DIES };
})();

/** Cada hora. */
function triggerRecull() {
  try { Recull.fes(); }
  catch (err) { Log.error('trigger.recull', err); }
}

/**
 * PROVA — executa-la després de posar les claus. NO ESCRIU RES.
 * Diu què hi ha a cada banda, amb el desnivell de cada sortida, perquè el
 * puguis comparar amb el del rellotge abans d'engegar-ho.
 */
function provaRecull() {
  var fins = Utils.avui(), b = Recull.busca(Utils.sumaDies(fins, -Recull.DIES), fins);
  var l = ['=== ELS ENTRENAMENTS, ENTREN SOLS? ==='];
  if (!b.fonts.length) {
    l.push('No hi ha cap clau. Posa INTERVALS_CLAU i GRAVL_CLAU a Propietats de l\'script.');
  }
  b.fonts.forEach(function (f) { l.push((b.errors[f] ? '  ✗ ' + b.errors[f] : '  ✓ ' + f + ' respon')); });
  l.push('', 'Sessions dels últims ' + Recull.DIES + ' dies: ' + b.sessions.length);
  b.sessions.forEach(function (s) {
    l.push('  ' + s.data + ' · ' + s.mena + ' · ' + Entrenaments.enUnaLinia(s) +
           (s.mena === 'trail' && !s.desnivell ? ' · SENSE DESNIVELL' : ''));
  });
  l.push('Dies amb passos: ' + Object.keys(b.passos).length);
  l.push('', 'No s\'ha escrit res. Si ho veus bé, executa instalaTriggers().');
  var text = l.join('\n');
  Logger.log(text);
  return text;
}

/** Porta d'un cop l'últim any. Es pot repetir: no duplica res. */
function recullUnAny() {
  var r = Recull.fes(365);
  var text = 'Sessions noves: ' + r.noves + '\nJa hi eren i s\'han completat: ' + r.omplertes +
             '\nSetmanes de passos: ' + r.passos +
             Object.keys(r.errors).map(function (k) { return '\n✗ ' + r.errors[k]; }).join('');
  Logger.log(text);
  return text;
}
