// =========================================================================
// VIBESTATION — SCRIPT PRINCIPAL (PRODUÇÃO ATUALIZADO E BLINDADO)
// =========================================================================

// 1. CONFIGURAÇÃO DO SUPABASE
const SUPABASE_URL = 'https://ynomcygrrrdyeiupnwhd.supabase.co'; 
const SUPABASE_KEY = 'sb_publishable_iVS4R6x463jb6bok4_vnlA_kpS82xYZ'; 

let supabaseClient = null;
let modoDemoOffline = false;

try {
    if (SUPABASE_URL.includes('seu-projeto') || !SUPABASE_URL || SUPABASE_KEY.includes('sua-chave')) {
        console.warn("⚠️ VibeStation em MODO DEMO (Offline). Usando LocalStorage para os gráficos.");
        modoDemoOffline = true;
    } else {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
} catch (error) {
    console.error("Erro ao conectar ao Supabase. Mudando para Modo Demo.", error);
    modoDemoOffline = true;
}

// 2. DICIONÁRIO INTELIGNETE DO SPOTIFY (SÉRIE DE ENDEREÇOS CORRIGIDA)
const SPOTIFY_PLAYLISTS = {
    // Trilhas por Matéria/Disciplina (Ativadas via Blur do Input)
    leitura: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWZFiv9JSvYSu', 
    exatas: 'https://open.spotify.com/embed/playlist/37i9dQZF1EA0UXw9b3Gg7f',   
    intenso: 'https://open.spotify.com/embed/playlist/37i9dQZF1EId9n09V3bV1h', 
    default: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0S6X1', 

    // Trilhas por Botão de Ambiente (IDs reais e funcionais sem os '...')
    chuva: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0',     
    cafeteria: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWVp9vNZatp7w?utm_source=generator&theme=0', 
    ondas: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0'      
};

// 3. CAPTURA DOS ELEMENTOS DA TELA (DOM)
const selectTempo = document.getElementById('select-tempo');
const selectDescanso = document.getElementById('select-descanso'); 
const displayTempo = document.getElementById('display-tempo');
const btnPlayPause = document.getElementById('btn-play-pause');
const btnReset = document.getElementById('btn-reset');
const inputDisciplina = document.getElementById('input-disciplina');
const timerStatus = document.getElementById('timer-status');
const spotifyPlayer = document.getElementById('spotify-player');
const containerProgresso = document.getElementById('container-progresso');
const botoesAmbiente = document.querySelectorAll('.btn-ambient'); 

// 4. VARIÁVEIS DE ESTADO DO CRONÔMETRO (MÁQUINA DE ESTADOS)
let duracaoCiclo = selectTempo ? parseInt(selectTempo.value, 10) : 30; 
let duracaoDescanso = selectDescanso ? parseInt(selectDescanso.value, 10) : 5; 
let tempoRestante = duracaoCiclo;
let timerId = null;
let estaExecutando = false;
let disciplinaAtual = "";
let modoAtual = 'foco'; 

// 5. ATUALIZAÇÃO DO TEMPO PELOS SELETORES
function mudarConfiguracaoTempo() {
    if (!estaExecutando) {
        if (selectTempo) duracaoCiclo = parseInt(selectTempo.value, 10);
        if (selectDescanso) duracaoDescanso = parseInt(selectDescanso.value, 10); 
        
        tempoRestante = duracaoCiclo;
        modoAtual = 'foco';
        atualizarDisplay();
    }
}
if (selectTempo) selectTempo.addEventListener('change', mudarConfiguracaoTempo);
if (selectDescanso) selectDescanso.addEventListener('change', mudarConfiguracaoTempo); 

// 6. TROCA INTELIGENTE DE TRILHA SONORA (POR TEXTO DA MATÉRIA)
function detectarEMudarPlaylist(textoDisciplina) {
    const texto = textoDisciplina.toLowerCase();
    let playlistSelecionada = SPOTIFY_PLAYLISTS.default;

    if (texto.includes('direito') || texto.includes('historia') || texto.includes('filosofia') || texto.includes('leitura')) {
        playlistSelecionada = SPOTIFY_PLAYLISTS.leitura;
    } else if (texto.includes('calculo') || texto.includes('algoritmo') || texto.includes('codigo') || texto.includes('engenharia') || texto.includes('arquitetura')) {
        playlistSelecionada = SPOTIFY_PLAYLISTS.exatas;
    } else if (texto.includes('prova') || texto.includes('urgente')) {
        playlistSelecionada = SPOTIFY_PLAYLISTS.intenso;
    }

    if (spotifyPlayer && spotifyPlayer.src !== playlistSelecionada) {
        spotifyPlayer.src = playlistSelecionada;
    }
}

if (inputDisciplina) {
    inputDisciplina.addEventListener('blur', () => {
        if (inputDisciplina.value.trim() !== "") {
            detectarEMudarPlaylist(inputDisciplina.value.trim());
        }
    });
}

// 7. ENGENHARIA DO TIMER (PLAY / PAUSE / RESET / TRANSIÇÕES)
function atualizarDisplay() {
    if (!displayTempo) return;
    const minutes = Math.floor(tempoRestante / 60);
    const segundos = tempoRestante % 60;
    displayTempo.textContent = `${minutes.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
}

function gerenciarTimer() {
    if (inputDisciplina && inputDisciplina.value.trim() === "") {
        inputDisciplina.value = "Estudo Geral";
    }

    disciplinaAtual = inputDisciplina ? inputDisciplina.value.trim() : "Estudo";

    if (!estaExecutando) {
        if (inputDisciplina) inputDisciplina.disabled = true;
        if (selectTempo) selectTempo.disabled = true; 
        if (selectDescanso) selectDescanso.disabled = true; 
        estaExecutando = true;

        if (modoAtual === 'foco') {
            document.body.className = "modo-foco";
            if (timerStatus) timerStatus.textContent = `🔥 Focado em: ${disciplinaAtual}`;
        } else {
            document.body.className = "modo-descanso";
            if (timerStatus) timerStatus.textContent = `💤 Relaxando...`;
        }

        if (btnPlayPause) btnPlayPause.innerHTML = `<i class="fa-solid fa-pause"></i> Pausar`;
        
        timerId = setInterval(() => {
            if (tempoRestante > 0) {
                tempoRestante--;
                atualizarDisplay();
            } else {
                if (modoAtual === 'foco') {
                    concluirSessaoDeEstudo(); 
                    
                    modoAtual = 'descanso';
                    tempoRestante = duracaoDescanso; 
                    document.body.className = "modo-descanso";
                    if (timerStatus) timerStatus.textContent = "💤 Tempo de foco esgotado! Iniciando descanso...";
                    
                    alert("🎉 Ciclo de foco concluído! Hora de descansar um pouco.");
                    atualizarDisplay();
                } else {
                    clearInterval(timerId);
                    estaExecutando = false;
                    modoAtual = 'foco';
                    alert("⏰ O tempo de descanso acabou! Pronto para focar novamente?");
                    resetarTimer();
                }
            }
        }, 1000);
    } else {
        clearInterval(timerId);
        estaExecutando = false;
        if (timerStatus) timerStatus.textContent = "Sessão em pausa";
        if (btnPlayPause) btnPlayPause.innerHTML = `<i class="fa-solid fa-play"></i> Retomar`;
    }
}

function resetarTimer() {
    clearInterval(timerId);
    estaExecutando = false;
    modoAtual = 'foco'; 
    if (selectTempo) duracaoCiclo = parseInt(selectTempo.value, 10); 
    if (selectDescanso) duracaoDescanso = parseInt(selectDescanso.value, 10); 
    
    tempoRestante = duracaoCiclo;
    atualizarDisplay();
    
    if (inputDisciplina) {
        inputDisciplina.disabled = false;
        inputDisciplina.value = "";
    }
    if (selectTempo) selectTempo.disabled = false;
    if (selectDescanso) selectDescanso.disabled = false; 
    
    document.body.className = "modo-relax";
    if (timerStatus) timerStatus.textContent = "Pronto para começar";
    if (btnPlayPause) btnPlayPause.innerHTML = `<i class="fa-solid fa-play"></i> Iniciar Foco`;
}

if (btnPlayPause) btnPlayPause.addEventListener('click', gerenciarTimer);
if (btnReset) btnReset.addEventListener('click', resetarTimer);

// 8. SALVAMENTO DE DADOS (SUPABASE / LOCALSTORAGE)
async function concluirSessaoDeEstudo() {
    const minutosSalvar = Math.max(Math.round(duracaoCiclo / 60), 1);

    if (modoDemoOffline || !supabaseClient) {
        let sessoesLocais = JSON.parse(localStorage.getItem('sessoes_estudo')) || [];
        sessoesLocais.push({ disciplina: disciplinaAtual, duracao_minutos: minutosSalvar });
        localStorage.setItem('sessoes_estudo', JSON.stringify(sessoesLocais));
        carregarEstatistica();
    } else {
        try {
            const { error } = await supabaseClient
                .from('sessoes_estudo')
                .insert([{ disciplina: disciplinaAtual, duracao_minutos: minutosSalvar }]);

            if (error) {
                console.error("Erro Supabase:", error.message);
                let sessoesLocais = JSON.parse(localStorage.getItem('sessoes_estudo')) || [];
                sessoesLocais.push({ disciplina: disciplinaAtual, duracao_minutos: minutosSalvar });
                localStorage.setItem('sessoes_estudo', JSON.stringify(sessoesLocais));
            }
            carregarEstatistica();
        } catch (err) {
            console.error("Erro na requisição:", err);
            carregarEstatistica();
        }
    }
}

async function carregarEstatistica() {
    if (!containerProgresso) return;
    let sessoes = [];

    if (modoDemoOffline || !supabaseClient) {
        sessoes = JSON.parse(localStorage.getItem('sessoes_estudo')) || [];
    } else {
        try {
            const { data, error } = await supabaseClient.from('sessoes_estudo').select('*');
            if (!error && data) {
                sessoes = data;
            } else {
                sessoes = JSON.parse(localStorage.getItem('sessoes_estudo')) || [];
            }
        } catch (err) {
            sessoes = JSON.parse(localStorage.getItem('sessoes_estudo')) || [];
        }
    }

    if (sessoes.length === 0) {
        containerProgresso.innerHTML = `<p class="loading-text">Nenhum progresso registrado ainda. Hora de focar!</p>`;
        return;
    }

    const consolidado = {};
    sessoes.forEach(sessao => {
        if (sessao && sessao.disciplina) {
            consolidado[sessao.disciplina] = (consolidado[sessao.disciplina] || 0) + (sessao.duracao_minutos || 0);
        }
    });

    containerProgresso.innerHTML = "";

    for (const [materia, minutos] of Object.entries(consolidado)) {
        const card = document.createElement('div');
        card.className = 'card-disciplina';
        const metaFicticia = 60; 
        const porcentagemBarra = Math.min((minutos / metaFicticia) * 100, 100);

        card.innerHTML = `
            <div class="info-meta">
                <span class="nome-materia">${materia}</span>
                <span class="tempo-acumulado">${minutos} min</span>
            </div>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width: ${porcentagemBarra}%"></div>
            </div>
        `;
        containerProgresso.appendChild(card);
    }
}

// 9. CONTROLE DOS SONS AMBIENTAIS + SINCRONIZAÇÃO DE PLAYLIST (REPARADO)
function desligarTodosOsSonsAmbiente() {
    botoesAmbiente.forEach(b => {
        b.classList.remove('ativo'); 
        const tipo = b.getAttribute('data-sound'); 
        const audio = document.getElementById(`audio-${tipo}`);
        if (audio) {
            audio.pause();
            audio.currentTime = 0; 
        }
    });
}

botoesAmbiente.forEach(botao => {
    botao.addEventListener('click', () => {
        const somTipo = botao.getAttribute('data-sound'); 
        const audioElement = document.getElementById(`audio-${somTipo}`);

        if (audioElement) {
            if (audioElement.paused) {
                // Desliga conflitos anteriores antes de iniciar o novo som
                desligarTodosOsSonsAmbiente();

                audioElement.play().catch(() => console.log("Áudio aguardando interação inicial."));
                botao.classList.add('ativo'); 

                // Atualiza o iframe com o ID correto e funcional da lista
                if (SPOTIFY_PLAYLISTS[somTipo] && spotifyPlayer) {
                    spotifyPlayer.src = SPOTIFY_PLAYLISTS[somTipo];
                    console.log(`[VibeStation] Tocando playlist do ambiente: ${somTipo}`);
                }
            } else {
                audioElement.pause();
                audioElement.currentTime = 0; 
                botao.classList.remove('ativo');

                if (spotifyPlayer && SPOTIFY_PLAYLISTS.default) {
                    spotifyPlayer.src = SPOTIFY_PLAYLISTS.default;
                }
            }
        }
    });
});

// INITIAL EXECUTION
mudarConfiguracaoTempo(); 
carregarEstatistica();