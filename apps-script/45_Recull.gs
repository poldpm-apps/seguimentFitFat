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
 *      la teva correcció. I si l'has esborrat, no torna. (Una sola excepció, i
 *      un sol cop: `reclassifica_`, el dia que la bici va tenir nom propi.)
 *   2. El que ja havies apuntat a mà o amb una captura no es duplica: la fila
 *      s'aprofita i només se li omplen els buits.
 *   3. Res no falla callant: si una font fa un dia que no respon, avisa. I si
 *      una sessió arriba buida perquè ve de Strava, també.
 *   4. Dues sessions d'Intervals que comencen alhora i duren el mateix són la
 *      mateixa, pujada per dos camins: només n'entra una.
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
  var EN_BICI = ['Ride', 'GravelRide', 'MountainBikeRide', 'EBikeRide', 'EMountainBikeRide', 'TrackRide'];
  var DE_FORCA = ['WeightTraining', 'Crossfit'];

  function autIntervals_(clau) {
    return 'Basic ' + Utilities.base64Encode('API_KEY:' + clau);
  }

  /** Quin esport és. Una sortida en bici feta sobre el rodet és rodet. */
  function menaDe_(a) {
    if (A_PEU.indexOf(a.type) !== -1) return 'trail';
    if (DE_FORCA.indexOf(a.type) !== -1) return 'forca';
    if (a.type === 'VirtualRide') return 'rodet';
    /* El que ve d'un simulador és rodet, digui el que digui el tipus. En Pol fa servir MyWhoosh. */
    if (/mywhoosh|zwift|rouvy/i.test([a.source, a.device_name, a.name].join(' '))) return 'rodet';
    if (EN_BICI.indexOf(a.type) === -1) return 'altre';
    return a.trainer === true || /\b(rodet|rodillo|indoor|interior)\b/i.test(String(a.name || '')) ? 'rodet' : 'gravel';
  }

  /** Una activitat d'Intervals, com una fila nostra. Null si no es pot llegir. */
  function deIntervals_(a) {
    /* Les que venen de Strava arriben buides: les recull `deStrava_`. */
    if (!a || !a.id || !a.type || !a.start_date_local) return null;
    var mena = menaDe_(a), alCarrer = mena === 'trail' || mena === 'gravel';
    var km = a.distance ? rodo_(a.distance / 1000, 2) : null;
    var des = rodo_(a.total_elevation_gain);
    var segons = a.moving_time || a.elapsed_time;
    return {
      origen: 'intervals:' + a.id,
      inici: inici_(a),   // només per comparar: no va al full
      data: String(a.start_date_local).slice(0, 10),
      mena: mena,
      titol: Utils.talla(String(a.name || a.type).trim(), 80),
      /* ELS QUILÒMETRES, NOMÉS ELS FETS DE DEBÒ i dels esports que els saben
         convertir en esforç. Els del rodet i els de la resta, a les notes. */
      km: alCarrer ? km : null,
      desnivell: alCarrer ? des : null,
      minuts: segons ? rodo_(segons / 60) : null,
      kcal: rodo_(a.calories),
      pulsacions: rodo_(a.average_heartrate),
      notes: !alCarrer && km ? String(km).replace('.', ',') + ' km' + (des ? ' i ' + des + ' m de desnivell' : '') : ''
    };
  }

  /** L'hora local en què comença, en minuts. Null si no hi és. */
  function inici_(a) {
    var t = Date.parse(String(a.start_date_local || '').slice(0, 19) + 'Z');
    return isFinite(t) ? t / 60000 : null;
  }

  /** Les que Strava no deixa llegir: només se'n sap que hi són. */
  function deStrava_(a) {
    if (!a || !a.id || a.type || a.source !== 'STRAVA') return null;
    return { id: String(a.id), inici: inici_(a), data: String(a.start_date_local || '').slice(0, 10) };
  }

  /** {sessions, buides}: les que es poden llegir i les que venen de Strava. */
  function sortides_(clau, desde, fins) {
    var l = demana_('Intervals.icu', 'https://intervals.icu/api/v1/athlete/0/activities?oldest=' +
                    desde + '&newest=' + fins, autIntervals_(clau));
    return { sessions: (l || []).map(deIntervals_).filter(Boolean),
             buides: (l || []).map(deStrava_).filter(Boolean) };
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
  /** Una hora universal, en minuts del rellotge d'aquí, com `inici_`. */
  function minutDAqui_(quan) {
    var t = Date.parse(Utilities.formatDate(new Date(quan), Config.zonaHoraria(), "yyyy-MM-dd'T'HH:mm:ss") + 'Z');
    return isFinite(t) ? t / 60000 : null;
  }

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
        hora: minutDAqui_(w.startDate),   // només per comparar: no va al full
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
    if (!buit_(f.origen) || String(f.data) !== s.data) return false;
    /* Una bici apuntada com a «altre» abans que tingués nom propi. */
    var bici = s.mena === 'gravel' || s.mena === 'rodet';
    if (String(f.mena) !== s.mena && !(bici && String(f.mena) === 'altre')) return false;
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
   * La mateixa activitat amb dos identificadors: el ciclocomputador i un fitxer
   * pujat a mà, per exemple. Comencen alhora i duren el mateix.
   */
  function bessones_(a, b) {
    if (a.origen === b.origen || !esHora_(a) || !esHora_(b)) return false;
    if (Math.abs(a.inici - b.inici) > 5) return false;
    if (a.minuts === null || b.minuts === null) return true;
    return Math.abs(a.minuts - b.minuts) <= Math.max(5, a.minuts * 0.15);
  }
  function esHora_(s) { return s.inici !== null && s.inici !== undefined; }

  /**
   * Què s'ha de fer amb cada sessió que arriba. No escriu res: ho diu.
   * `files` és el full tal com és, amb les esborrades incloses.
   *
   * UNA FILA POT TENIR MÉS D'UN ORIGEN, separats per «|»: el de les sessions
   * bessones s'hi apunta. Si només se saltessin, el dia que esborressis la
   * primera d'Intervals.icu l'altra entraria com a nova.
   */
  function encaixa(files, noves) {
    var vistes = {}, preses = {}, r = { noves: [], omplen: [], repetides: 0 };
    /* De cada origen, com s'hi afegeix el d'una bessona. */
    files.forEach(function (f) {
      if (buit_(f.origen)) return;
      var fila = { origen: String(f.origen) }, canvi = null;
      var afegeix = function (o) {
        fila.origen += '|' + o;
        if (!canvi) r.omplen.push(canvi = { id: f.id, canvis: {} });
        canvi.canvis.origen = fila.origen;
      };
      fila.origen.split('|').forEach(function (o) { vistes[o] = afegeix; });
    });

    noves.forEach(function (s) {
      if (vistes[s.origen]) { r.repetides++; return; }

      var bessona = noves.filter(function (n) { return vistes[n.origen] && bessones_(n, s); })[0];
      if (bessona) {
        var afegeix = vistes[bessona.origen];
        afegeix(s.origen);
        vistes[s.origen] = afegeix;
        r.repetides++;
        return;
      }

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
      if (!seva) {
        var nova = {};
        for (var k in s) if (k !== 'inici' && k !== 'hora') nova[k] = s[k];
        vistes[s.origen] = function (o) { nova.origen += '|' + o; };
        r.noves.push(nova);
        return;
      }

      preses[seva.id] = true;
      var canvis = { origen: s.origen };
      if (String(seva.mena) !== s.mena) canvis.mena = s.mena;
      vistes[s.origen] = function (o) { canvis.origen += '|' + o; };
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
    var r = { sessions: [], buides: [], passos: {}, errors: {}, fonts: [] };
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
        var i = sortides_(ci, desde, fins);
        r.sessions = r.sessions.concat(i.sessions);
        r.buides = nomesDeStrava_(i.buides, r.sessions);
        /* Des d'un dilluns: mitja setmana de passos no és la setmana. */
        r.passos = passosPerDia_(ci, Utils.dillunsDe(desde), fins);
      });
    }
    return r;
  }

  /**
   * Les de Strava que no han arribat també per un altre camí. La força de Gravl
   * també hi va a parar, i allà l'hora no és ben bé la mateixa: mitja hora de marge.
   */
  function nomesDeStrava_(buides, sessions) {
    return buides.filter(function (b) {
      return !sessions.some(function (s) {
        if (!esHora_(b)) return false;
        if (esHora_(s)) return Math.abs(b.inici - s.inici) <= 5;
        return s.hora !== null && s.hora !== undefined && Math.abs(b.inici - s.hora) <= 30;
      });
    });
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
      if (Dades.capcalera('Entrenaments').indexOf('origen') === -1 ||
          Dades.capcalera('Seguiment').indexOf('rodet') === -1) Esquema.sincronitza();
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
    try { reclassifica_(); }
    catch (err) { Log.avis('recull', 'No he pogut posar nom a la bici d\'abans: ' + err.message); }
    var r = { fonts: b.fonts, noves: e.noves.length, omplertes: e.omplen.length,
              passos: passos, errors: b.errors };
    if (r.noves || r.omplertes || r.passos) Log.info('recull', 'Entrenaments recollits', r);
    vigila_(b);
    /* Només el repàs de cada hora: l'import d'un any en trobaria de velles. */
    /* I amb totes dues fonts bé: si Gravl no respon, no se sap si la de Strava
       és una sessió de força que ja té. */
    if (!dies && !Object.keys(b.errors).length) vigilaStrava_(b.buides);
    return r;
  }

  /**
   * LA BICI D'ABANS. Fins al 26-12-2026 entrava com a «altre», amb els
   * quilòmetres a les notes. Es torna a demanar a Intervals.icu quin esport era
   * cada una i se li posa el nom i les xifres. Es fa un sol cop, i si falla es
   * torna a provar a l'hora següent. El que hagis escrit tu no es toca.
   */
  var PROP_BICI = 'RECULL_BICI_AMB_NOM';
  function reclassifica_() {
    var p = props_(), ci = p.getProperty(PROP_INTERVALS);
    if (!ci || p.getProperty(PROP_BICI)) return;
    function velles() {
      return Dades.llegeix('Entrenaments').filter(function (f) {
        return String(f.mena) === 'altre' && /^\d{4}-\d{2}-\d{2}$/.test(String(f.data)) &&
               String(f.origen || '').indexOf('intervals:') !== -1;
      });
    }
    var l = velles(), fetes = 0;
    if (l.length) {
      var desde = l.map(function (f) { return String(f.data); }).sort()[0], per = {};
      sortides_(ci, desde, Utils.avui()).sessions.forEach(function (s) { per[s.origen] = s; });
      ambBloqueig_(function () {
        Dades.invalida('Entrenaments');
        velles().forEach(function (f) {
          var s = String(f.origen).split('|').map(function (o) { return per[o]; }).filter(Boolean)[0];
          if (!s || (s.mena !== 'gravel' && s.mena !== 'rodet')) return;
          var canvis = { mena: s.mena };
          if (buit_(f.km) && s.km !== null) canvis.km = s.km;
          if (buit_(f.desnivell) && s.desnivell !== null) canvis.desnivell = s.desnivell;
          /* La nota que hi havia posat el recull, i només aquella. */
          if (s.mena === 'gravel' && /^[\d,]+ km( i \d+ m de desnivell)?$/.test(String(f.notes || ''))) canvis.notes = '';
          Dades.actualitza('Entrenaments', f.id, canvis);
          fetes++;
        });
      });
    }
    p.setProperty(PROP_BICI, Utils.avui());
    Log.info('recull', 'La bici d\'abans ja té nom', { sessions: fetes });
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

  /**
   * UNA SESSIÓ QUE VE DE STRAVA NO ES POT LLEGIR, i callar-ho faria pensar que
   * el recull no va. S'avisa un sol cop per sessió, i al cap de tres hores: la
   * còpia de Strava sovint arriba abans que la bona.
   */
  function vigilaStrava_(buides) {
    var p = props_(), abans = Utils.desJson(p.getProperty('RECULL_STRAVA'), null) || {};
    var ara = {}, dir = [];
    buides.forEach(function (b) {
      var v = abans[b.id] || Date.now();
      if (v !== 'avisat' && Date.now() - v >= 3 * 3600 * 1000) { v = 'avisat'; dir.push(b); }
      ara[b.id] = v;
    });
    /* Es reescriu sencer: les que ja no surten a la finestra se'n van soles. */
    if (JSON.stringify(ara) !== JSON.stringify(abans)) p.setProperty('RECULL_STRAVA', JSON.stringify(ara));
    if (!dir.length) return;
    var dies = dir.map(function (b) { return b.data ? b.data.slice(8) + '/' + b.data.slice(5, 7) : ''; })
                  .filter(Boolean).join(', ');
    Notifica.envia(dir.length === 1 ? 'Una sessió no ha pogut entrar' : dir.length + ' sessions no han pogut entrar',
                   (dies ? 'Del ' + dies + '. ' : '') + 'Ha arribat per Strava, que no la deixa llegir. ' +
                   'Connecta l\'aparell directament amb Intervals.icu o puja-hi el fitxer .fit.',
                   { url: 'entrenaments', etiqueta: 'recull-strava' });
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
  b.buides.forEach(function (s) {
    l.push('  ' + (s.data || 'sense data') + ' · ve de Strava i no es pot llegir');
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
