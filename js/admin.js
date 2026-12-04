'use strict';
/* ============================================================
 * CONSOLE ADM: um "cmd" com senha para testar o jogo
 * (dinheiro infinito, fases liberadas, conquistas liberadas...)
 * A senha padrão é "chevette" e pode ser trocada com o comando SENHA.
 * Obs.: é só uma trava de brincadeira dentro do jogo (fica no navegador).
 * ============================================================ */
const Admin = (() => {
  const PASS_KEY = 'murilo_adm_pass';
  const DEFAULT_PASS = 'chevette';
  let logged = false, history = [], hIdx = 0, tries = 0;

  const $ = (id) => document.getElementById(id);
  const pass = () => (Store.get(PASS_KEY) || DEFAULT_PASS);

  function print(text, cls = '') {
    const out = $('adm-out');
    for (const line of String(text).split('\n')) {
      const d = document.createElement('div');
      d.className = 'adm-ln ' + cls;
      d.textContent = line || '\u00a0';
      out.appendChild(d);
    }
    out.scrollTop = out.scrollHeight;
  }
  function setPrompt() {
    $('adm-prompt').textContent = logged ? 'C:\\MURILO\\ADM>' : 'SENHA>';
    $('adm-input').type = logged ? 'text' : 'password';
  }

  function open() {
    showScreen('admin');
    const out = $('adm-out');
    if (!out.childElementCount) {
      print('MURILO OS [VERSAO 1.0.2026]');
      print('(C) OFICINA DO CHEVETTE. TODOS OS DIREITOS RESERVADOS.');
      print('');
    }
    if (!logged) print('ACESSO RESTRITO. DIGITE A SENHA DE ADMINISTRADOR:', 'warn');
    setPrompt();
    setTimeout(() => $('adm-input').focus(), 30);
  }

  const save = () => currentSave();
  const done = (s, msg) => { writeSave(s); applySettingsUI(); Achievements.refreshMenuButton(); print(msg, 'ok'); };

  const HELP = [
    'COMANDOS DISPONIVEIS:',
    '  AJUDA               MOSTRA ESTA LISTA',
    '  STATUS              MOSTRA O QUE ESTA LIGADO',
    '  DINHEIRO INFINITO   LIGA/DESLIGA O DINHEIRO INFINITO',
    '  DINHEIRO <VALOR>    DEFINE O SALDO (EX.: DINHEIRO 50000)',
    '  LIBERAR FASES       LIBERA TODAS AS FASES, PECAS E A FASE SECRETA',
    '  BLOQUEAR FASES      VOLTA A LIBERAR AS FASES POR VITORIA',
    '  CONQUISTAS          DESBLOQUEIA TODAS AS CONQUISTAS (E A PLATINA)',
    '  ZERAR CONQUISTAS    APAGA AS CONQUISTAS',
    '  TUDO                DINHEIRO INFINITO + FASES + CONQUISTAS',
    '  CASAMENTO           REFAZ A ESCOLHA DA NOIVA (ABRE A TELA NA HORA)',
    '  DIVORCIO            DESFAZ O CASAMENTO ATUAL',
    '  CLARA               A CLARA APARECE NA PROXIMA CORRIDA',
    '  SENHA <NOVA>        TROCA A SENHA DO CONSOLE',
    '  CLS                 LIMPA A TELA',
    '  LOGOUT              SAI DO MODO ADM',
    '  SAIR                VOLTA PARA AS OPCOES',
  ].join('\n');

  const COMMANDS = {
    ajuda: () => print(HELP), help: () => print(HELP), '?': () => print(HELP),
    status() {
      const s = save(), ach = Object.keys(s.ach || {}).length;
      print([
        'DINHEIRO INFINITO : ' + (s.infiniteMoney ? 'SIM' : 'NAO'),
        'SALDO             : ' + fmtMoney(s.money),
        'FASES LIBERADAS   : ' + (s.unlockAll ? 'SIM' : 'NAO'),
        'FASE SECRETA      : ' + (s.secretUnlocked || s.unlockAll ? 'LIBERADA' : 'BLOQUEADA'),
        'CONQUISTAS        : ' + ach + '/' + Achievements.list.length + (s.platinum ? ' (PLATINA)' : ''),
      ].join('\n'));
    },
    dinheiro(arg) {
      const s = save();
      if (/^infinito/.test(arg)) {
        const on = / off| nao| desl/.test(arg) ? false : / on| sim| lig/.test(arg) ? true : !s.infiniteMoney;
        s.infiniteMoney = on;
        return done(s, on ? 'DINHEIRO INFINITO LIGADO. MELHORIAS DE GRACA NA OFICINA.' : 'DINHEIRO INFINITO DESLIGADO.');
      }
      const v = Math.floor(Number(arg.replace(/[^\d]/g, '')));
      if (!arg || !isFinite(v)) return print('USO: DINHEIRO INFINITO  OU  DINHEIRO <VALOR>', 'err');
      s.money = Math.min(v, 99999999);
      done(s, 'SALDO DEFINIDO PARA ' + fmtMoney(s.money) + '.');
    },
    liberar(arg) {
      if (arg && !/^fase/.test(arg) && arg !== 'tudo') return print('USO: LIBERAR FASES', 'err');
      const s = save(); s.unlockAll = true; s.secretUnlocked = true;
      done(s, 'TODAS AS FASES, PECAS E A FASE SECRETA DO ALEK LIBERADAS.');
    },
    bloquear() {
      const s = save(); s.unlockAll = false;
      done(s, 'FASES VOLTARAM A SER LIBERADAS POR VITORIA.');
    },
    conquistas() {
      const s = save(); s.ach = s.ach || {};
      const now = Date.now();
      let n = 0;
      for (const a of Achievements.list) if (!s.ach[a.id]) { s.ach[a.id] = now; n++; }
      s.platinum = true;
      done(s, n + ' CONQUISTAS DESBLOQUEADAS. PLATINA LIBERADA (VEJA A SALA DE TROFEUS).');
    },
    zerar(arg) {
      if (!/^conquista/.test(arg)) return print('USO: ZERAR CONQUISTAS', 'err');
      const s = save(); s.ach = {}; s.platinum = false;
      done(s, 'CONQUISTAS APAGADAS.');
    },
    tudo() {
      const s = save();
      s.infiniteMoney = true; s.unlockAll = true; s.secretUnlocked = true;
      s.ach = s.ach || {};
      for (const a of Achievements.list) if (!s.ach[a.id]) s.ach[a.id] = Date.now();
      s.platinum = true;
      done(s, 'MODO DEUS ATIVADO: DINHEIRO INFINITO, TUDO LIBERADO E TODAS AS CONQUISTAS.');
    },
    casamento() {
      const s = save();
      const old = s.spouse && BRIDES[s.spouse] ? BRIDES[s.spouse].name : null;
      delete s.spouse; s.platinum = true;                      // a escolha só aparece com a platina
      done(s, (old ? 'CASAMENTO COM ' + old + ' DESFEITO. ' : '') + 'ABRINDO A ESCOLHA DA NOIVA...');
      setTimeout(() => Brides.openChoice(), 700);
    },
    divorcio() {
      const s = save();
      if (!s.spouse) return print('O MURILO AINDA ESTA SOLTEIRO.', 'warn');
      const old = BRIDES[s.spouse] ? BRIDES[s.spouse].name : s.spouse;
      delete s.spouse;
      done(s, 'DIVORCIO DE ' + old + ' CONCLUIDO. RECEBA A RECOMPENSA DE NOVO NA SALA DE TROFEUS (OU USE CASAMENTO).');
    },
    clara() { Clara.forceNext(); print('A CLARA VAI APARECER NA PROXIMA CORRIDA (MENOS NA PRIMEIRA E NAS FINAIS).', 'ok'); },
    senha(arg) {
      const p = arg.trim();
      if (p.length < 3) return print('USO: SENHA <NOVA>  (MINIMO 3 LETRAS)', 'err');
      Store.set(PASS_KEY, p);
      print('SENHA ALTERADA.', 'ok');
    },
    cls() { $('adm-out').innerHTML = ''; }, limpar() { $('adm-out').innerHTML = ''; },
    logout() { logged = false; setPrompt(); print('SESSAO ENCERRADA.', 'warn'); },
    sair() { close(); }, exit() { close(); },
  };

  function run(raw) {
    const line = raw.trim();
    if (!logged) {
      print('SENHA> ' + '*'.repeat(line.length), 'dim');
      if (line.toLowerCase() === pass().toLowerCase()) {
        logged = true; tries = 0;
        print('ACESSO LIBERADO. BEM-VINDO, ADMINISTRADOR.', 'ok');
        print('');
        print(HELP);
        AudioFX.buy && AudioFX.buy();
      } else {
        tries++;
        print('SENHA INCORRETA.' + (tries >= 3 ? ' (DICA: O SONHO DO MURILO)' : ''), 'err');
      }
      setPrompt();
      return;
    }
    print('C:\\MURILO\\ADM> ' + line, 'dim');
    if (!line) return;
    history.push(line); hIdx = history.length;
    const low = line.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const [cmd, ...rest] = low.split(/\s+/);
    const argRaw = line.trim().split(/\s+/).slice(1).join(' ');
    const fn = COMMANDS[cmd];
    if (!fn) return print("'" + cmd.toUpperCase() + "' NAO E RECONHECIDO COMO UM COMANDO. DIGITE AJUDA.", 'err');
    fn(cmd === 'senha' ? argRaw : rest.join(' '));
  }

  function close() { document.getElementById('opt-msg').textContent = ''; applySettingsUI(); showScreen('options'); }

  function init() {
    $('adm-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('adm-input');
      run(inp.value); inp.value = '';
    });
    $('adm-input').addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (!logged || !history.length) return;
      if (e.key === 'ArrowUp') { hIdx = Math.max(0, hIdx - 1); e.target.value = history[hIdx]; e.preventDefault(); }
      if (e.key === 'ArrowDown') { hIdx = Math.min(history.length, hIdx + 1); e.target.value = history[hIdx] || ''; e.preventDefault(); }
    });
    $('scr-admin').addEventListener('click', (e) => { if (!e.target.closest('button')) $('adm-input').focus(); });
  }

  return { open, init };
})();
