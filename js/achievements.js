'use strict';
/* ============================================================
 * CONQUISTAS e SALA DE TROFÉUS
 *
 * Cada conquista: id, ícone, nome, descrição e (opcional)
 *   goal + stat: conquista por contador (ex.: usar 50 nitros), mostra barra de progresso
 *   secret: fica "???" no mural até ser conquistada
 *   tier: bronze | prata | ouro | lenda (cor da placa no mural)
 * O jogo avisa os eventos com Achievements.event('nome', dados).
 * Para criar uma conquista nova: adicione aqui e chame unlock/count no evento certo.
 * ============================================================ */
const ACHIEVEMENTS = [
  // ---- campanha ----
  { id: 'first_win',  icon: '🏁', tier: 'bronze', name: 'PRIMEIRA VITÓRIA',       desc: 'Vença sua primeira corrida.' },
  { id: 'stage_chara', icon: '🌈', tier: 'bronze', name: 'ORGULHO NA PISTA',      desc: 'Vença a etapa do Chara.' },
  { id: 'stage_dg',   icon: '🏙️', tier: 'prata',  name: 'REI DA MARGINAL',        desc: 'Vença a etapa do DG.' },
  { id: 'stage_ang',  icon: '🦁', tier: 'prata',  name: 'SOBREVIVENTE DA SAVANA', desc: 'Vença a etapa do Angolano.' },
  { id: 'champion',   icon: '🏆', tier: 'ouro',   name: 'O CHEVETTE É MEU!',      desc: 'Vença o campeonato contra o Francisco.' },
  { id: 'alek',       icon: '👑', tier: 'lenda',  name: 'REI DO CARRINHO',        desc: 'Vença o chefe secreto Alek.', secret: true },
  { id: 'golden',     icon: '✨', tier: 'lenda',  name: 'OURO PURO',              desc: 'Corra com o Chevette Dourado.', secret: true },
  // ---- habilidade ----
  { id: 'podium',     icon: '🥇', tier: 'prata',  name: 'DONO DO PÓDIO',          desc: 'Termine 10 corridas em 1º lugar geral.', stat: 'firsts', goal: 10 },
  { id: 'records',    icon: '⏱️', tier: 'prata',  name: 'CONTRA O RELÓGIO',       desc: 'Tenha recorde de tempo em 10 pistas.', stat: 'records', goal: 10 },
  { id: 'overtakes',  icon: '💨', tier: 'bronze', name: 'COMEDOR DE POEIRA',      desc: 'Faça 100 ultrapassagens.', stat: 'overtakes', goal: 100 },
  { id: 'nitro',      icon: '🔥', tier: 'bronze', name: 'PÉ NO FOGO',             desc: 'Use o nitro 50 vezes.', stat: 'nitros', goal: 50 },
  { id: 'items',      icon: '🎁', tier: 'bronze', name: 'CAIXINHA DE SURPRESAS',  desc: 'Use 30 itens de poder.', stat: 'items', goal: 30 },
  { id: 'wins25',     icon: '🏎️', tier: 'ouro',   name: 'LENDA DO ASFALTO',       desc: 'Vença 25 corridas.', stat: 'wins', goal: 25 },
  // ---- oficina ----
  { id: 'maxed',      icon: '🔧', tier: 'prata',  name: 'OFICINA COMPLETA',       desc: 'Leve uma melhoria ao nível máximo.' },
  { id: 'rich',       icon: '💰', tier: 'ouro',   name: 'MILIONÁRIO DO ASFALTO',  desc: 'Junte $ 50.000 de uma vez.' },
  // ---- zoeira ----
  { id: 'burger',     icon: '🍔', tier: 'bronze', name: 'SUBORNO GOURMET',        desc: 'Seja liberado pelo Matt com um hambúrguer.' },
  { id: 'escape',     icon: '🚓', tier: 'prata',  name: 'FUGITIVO',               desc: 'Escape da blitz do Matt sem ser pego.' },
  { id: 'jailed',     icon: '🚔', tier: 'bronze', name: 'FICHA SUJA',             desc: 'Seja preso pelo Matt.' },
  { id: 'river',      icon: '💧', tier: 'bronze', name: 'BANHO NO RIO',           desc: 'Caia no rio pulando a rampa.' },
  { id: 'clara_pass', icon: '🏖️', tier: 'prata',  name: 'PASSOU PELA CLARA',      desc: 'Ultrapasse a Clara quando ela tentar te atrapalhar.' },
  { id: 'clara_chair', icon: '🪑', tier: 'bronze', name: 'CADEIRADA',              desc: 'Bata numa cadeira de praia da Clara.' },
  { id: 'robbed',     icon: '🛒', tier: 'bronze', name: 'HUMILHADO',              desc: 'Perca o Chevette para o carrinho de mão do Alek.', secret: true },
];

const Achievements = (() => {
  const byId = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
  const queue = [];
  let showing = false;

  const save = () => currentSave();
  const has = (s, id) => !!(s.ach && s.ach[id]);
  const statOf = (s, k) => (s.stats && s.stats[k]) || 0;

  /** Desbloqueia (uma vez só), salva e mostra o aviso */
  function unlock(id, s) {
    const own = !s;
    s = s || save();
    if (!byId[id] || has(s, id)) return false;
    s.ach = s.ach || {};
    s.ach[id] = Date.now();
    queue.push(byId[id]);
    // PLATINA: todas as conquistas -> recompensa esperando na sala de troféus
    if (!s.platinum && ACHIEVEMENTS.every((a) => s.ach[a.id])) {
      s.platinum = true;
      queue.push({ icon: '💍', tier: 'lenda', name: 'PLATINOU O JOGO!', sub: 'UMA RECOMPENSA TE ESPERA NA SALA DE TROFÉUS', long: true });
    }
    if (own) writeSave(s);
    if (!showing) nextToast();
    if (own) refreshMenuButton();
    else setTimeout(refreshMenuButton, 0);                        // depois do save ser gravado
    return true;
  }
  /** Soma num contador e desbloqueia as conquistas que bateram a meta */
  function count(stat, n, s) {
    const own = !s;
    s = s || save();
    s.stats = s.stats || {};
    s.stats[stat] = statOf(s, stat) + (n || 1);
    for (const a of ACHIEVEMENTS) if (a.stat === stat && s.stats[stat] >= a.goal) unlock(a.id, s);
    if (own) writeSave(s);
  }
  /** Conquistas que dependem do estado do save (etapas, dinheiro, oficina, recordes) */
  function checkSave(s) {
    const own = !s;
    s = s || save();
    const cleared = (key) => { const i = STAGES.findIndex((st) => st.key === key); return i >= 0 && stageCleared(s, i); };
    if (cleared('chara')) unlock('stage_chara', s);
    if (cleared('dg')) unlock('stage_dg', s);
    if (cleared('angolano')) unlock('stage_ang', s);
    if (cleared('boss') || s.finished) unlock('champion', s);
    if (cleared('alek')) unlock('alek', s);
    if (s.money >= 50000 && !s.infiniteMoney) unlock('rich', s);
    if (Object.values(s.upgrades || {}).some((v) => v >= UPGRADE_MAX)) unlock('maxed', s);
    s.stats = s.stats || {};
    s.stats.records = Object.keys(s.bestTimes || {}).length;
    if (s.stats.records >= 10) unlock('records', s);
    // saves de antes das conquistas: conta o que já foi feito
    const wonTracks = Object.keys(s.wins || {}).length;
    if (wonTracks > 0) unlock('first_win', s);
    s.stats.wins = Math.max(statOf(s, 'wins'), wonTracks);
    if (s.stats.wins >= 25) unlock('wins25', s);
    if (own) writeSave(s);
  }

  /** Eventos vindos do jogo */
  function event(name, d = {}) {
    const s = save();
    switch (name) {
      case 'race_start': if (d.model === 'goldchevette') unlock('golden', s); break;
      case 'race_finish':
        if (d.win) { unlock('first_win', s); count('wins', 1, s); }
        if (d.position === 1) count('firsts', 1, s);
        if (!d.win && d.rivalKey === 'alek') unlock('robbed', s);
        checkSave(s);
        break;
      case 'nitro': count('nitros', 1, s); break;
      case 'item': count('items', 1, s); break;
      case 'overtake': count('overtakes', 1, s); break;
      case 'burger': unlock('burger', s); break;
      case 'escape': unlock('escape', s); break;
      case 'jailed': unlock('jailed', s); break;
      case 'river': unlock('river', s); break;
      case 'clara_pass': unlock('clara_pass', s); break;
      case 'clara_chair': unlock('clara_chair', s); break;
      case 'upgrade': checkSave(s); break;
      default: return;
    }
    writeSave(s);
  }

  /* ---------- Aviso "CONQUISTA DESBLOQUEADA" (canto de cima, em fila) ---------- */
  function nextToast() {
    const a = queue.shift();
    if (!a) { showing = false; return; }
    showing = true;
    let el = document.getElementById('ach-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ach-toast';
      document.getElementById('wrap').appendChild(el);
    }
    el.className = 'ach-toast tier-' + a.tier;
    el.innerHTML = a.sub
      ? `<span class="ach-ico">${a.icon}</span><div><b>${a.name}</b><small>${a.sub}</small></div>`
      : `<span class="ach-ico">${a.icon}</span><div><small>🏆 CONQUISTA DESBLOQUEADA</small><b>${a.name}</b></div>`;
    void el.offsetWidth;                    // reinicia a animação
    el.classList.add('show');
    if (typeof AudioFX !== 'undefined') {
      const notes = a.long ? [523, 659, 784, 1047, 1319, 1568] : [784, 988, 1319];
      notes.forEach((f, i) => setTimeout(() => AudioFX.tone(f, 0.16, 'square', 0.08), i * 110));
    }
    setTimeout(() => { el.classList.remove('show'); setTimeout(nextToast, 450); }, a.long ? 5500 : 3200);
  }

  /* ---------- Sala de troféus (mural) ---------- */
  function renderRoom() {
    const s = save();
    const got = ACHIEVEMENTS.filter((a) => has(s, a.id)).length;
    document.getElementById('troph-count').textContent = `${got} / ${ACHIEVEMENTS.length} CONQUISTAS`;
    document.getElementById('troph-bar').style.width = Math.round(100 * got / ACHIEVEMENTS.length) + '%';
    // recompensa de platina: botão para receber, ou o "certificado" do casamento
    const rw = document.getElementById('troph-reward');
    if (s.spouse && typeof BRIDES !== 'undefined' && BRIDES[s.spouse]) {
      const b = BRIDES[s.spouse];
      rw.innerHTML = `<div class="reward-box married"><span class="res-ico">💍</span><div><b>CASADO COM ${b.name}</b><small>BÔNUS NAS CORRIDAS: ${b.perk}</small></div>` +
        '<button data-action="replay-wedding">REVER CASAMENTO</button></div>';
    } else if (s.platinum) {
      rw.innerHTML = '<div class="reward-box pending"><span class="res-ico">🎁</span><div><b>VOCÊ PLATINOU O JOGO!</b><small>Uma recompensa muito especial está esperando por você.</small></div>' +
        '<button data-action="claim-reward" class="glow">RECEBER RECOMPENSA</button></div>';
    } else rw.innerHTML = '';
    document.getElementById('troph-wall').innerHTML = ACHIEVEMENTS.map((a) => {
      const ok = has(s, a.id), hidden = a.secret && !ok;
      const prog = a.goal && !ok ? Math.min(a.goal, statOf(s, a.stat)) : null;
      const date = ok ? new Date(s.ach[a.id]).toLocaleDateString('pt-BR') : '';
      return `<div class="plaque tier-${a.tier} ${ok ? 'got' : 'locked'}" title="${hidden ? 'Conquista secreta' : a.desc}">
        <span class="plaque-ico">${hidden ? '❔' : ok ? a.icon : '🔒'}</span>
        <b class="plaque-name">${hidden ? '???' : a.name}</b>
        <small class="plaque-desc">${hidden ? 'CONQUISTA SECRETA' : a.desc}</small>
        ${prog !== null ? `<span class="plaque-bar"><i style="width:${Math.round(100 * prog / a.goal)}%"></i></span><small class="plaque-prog">${prog} / ${a.goal}</small>` : ''}
        ${ok ? `<small class="plaque-date">${date}</small>` : ''}
      </div>`;
    }).join('');
  }

  /** Botão TROFÉUS do menu: fica escondido até a primeira conquista */
  function refreshMenuButton() {
    const b = document.getElementById('btn-trophies');
    if (!b) return;
    const s = loadSave();
    const any = !!(s && s.ach && Object.keys(s.ach).length);
    if (any && b.hidden) b.classList.add('new-unlock');           // brilha na primeira vez que aparece
    b.hidden = !any;
    const pending = !!(s && s.platinum && !s.spouse);
    b.classList.toggle('reward', pending);                         // recompensa esperando: botão pulsando com "!"
    b.textContent = pending ? '🏆 TROFÉUS 🎁' : '🏆 TROFÉUS';
  }

  return { unlock, count, event, checkSave, renderRoom, refreshMenuButton, list: ACHIEVEMENTS };
})();
