const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { autenticar, buscarLinha, buscarParadasPorLinha, previsao, posicoes } = require('./sptrans');

const client = new Client({
    authStrategy: new LocalAuth()
});

const delay = ms => new Promise(res => setTimeout(res, ms));

client.on('qr', qr => {
    qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
    console.log('✅ Bot conectado ao WhatsApp');
    await autenticar();
});

// MENU PRINCIPAL
async function enviarMenu(chat, nome) {
    await delay(2000);
    await chat.sendStateTyping();
    await delay(2500);

    let saudacao = "Olá!";
    if (nome) saudacao = `Olá, ${nome.split(" ")[0]}!`;

    await client.sendMessage(chat.id._serialized, 
`${saudacao} 👋  
Sou o *Guia dos Ônibus de Itaquera*.  
Posso te ajudar com informações em tempo real.  

Digite uma das opções abaixo:  

1️⃣ - Como funciona  
2️⃣ - Procurar uma linha  
3️⃣ - Ver paradas de uma linha  
4️⃣ - Previsão de chegada  
5️⃣ - Posição dos ônibus em circulação`);
}

// Quando alguém mandar oi, olá, etc → mostra o menu
client.on('message', async msg => {
    const chat = await msg.getChat();

    if (msg.body.match(/^(oi|olá|ola|menu|bom dia|boa tarde|boa noite)$/i) && msg.from.endsWith('@c.us')) {
        const contact = await msg.getContact();
        await enviarMenu(chat, contact.pushname);
        return;
    }

    // === OPÇÃO 1 - Explicação ===
    if (msg.body === '1' && msg.from.endsWith('@c.us')) {
        await delay(2000);
        await chat.sendStateTyping();
        await delay(3000);
        await client.sendMessage(msg.from, 
`ℹ️ *Como funciona:*  
Você digita o número da opção que deseja.  

Exemplo:  
- Para procurar uma linha, digite: *2 8000*  
- Para ver paradas dessa linha, digite: *3 8000*  
- Para previsão, digite: *4 [código da parada] [código da linha]*  

Simples assim! 🙂`);

        await enviarMenu(chat);
    }

    // === OPÇÃO 2 - Buscar Linha ===
    if (msg.body.startsWith('2 ') && msg.from.endsWith('@c.us')) {
        const termo = msg.body.replace('2 ', '').trim();
        const linhas = await buscarLinha(termo);

        await delay(2000);
        await chat.sendStateTyping();
        await delay(2500);

        if (linhas.length === 0) {
            await client.sendMessage(msg.from, `❌ Não encontrei nenhuma linha com "${termo}".`);
        } else {
            let resposta = "🚍 *Linhas encontradas:*\n\n";
            linhas.forEach(l => {
                resposta += `• Linha: ${l.lt}-${l.tl}\n  De: ${l.tp}\n  Para: ${l.ts}\n  Código: ${l.cl}\n\n`;
            });
            await client.sendMessage(msg.from, resposta);
        }

        await enviarMenu(chat);
    }

    // === OPÇÃO 3 - Buscar Paradas ===
    if (msg.body.startsWith('3 ') && msg.from.endsWith('@c.us')) {
        const codigoLinha = msg.body.replace('3 ', '').trim();
        const paradas = await buscarParadasPorLinha(codigoLinha);

        await delay(2000);
        await chat.sendStateTyping();
        await delay(2500);

        if (paradas.length === 0) {
            await client.sendMessage(msg.from, `❌ Não encontrei paradas para a linha ${codigoLinha}.`);
        } else {
            let resposta = `🚌 *Paradas da linha ${codigoLinha}:*\n\n`;
            paradas.slice(0, 8).forEach(p => {
                resposta += `• Nome: ${p.np}\n  Endereço: ${p.ed}\n  Código da parada: ${p.cp}\n\n`;
            });
            resposta += `Mostrando até 8 paradas.`;
            await client.sendMessage(msg.from, resposta);
        }

        await enviarMenu(chat);
    }

    // === OPÇÃO 4 - Previsão ===
    if (msg.body.startsWith('4 ') && msg.from.endsWith('@c.us')) {
        const [_, codigoParada, codigoLinha] = msg.body.split(" ");
        if (!codigoParada || !codigoLinha) {
            await client.sendMessage(msg.from, "⚠️ Use assim: *4 [código da parada] [código da linha]*");
            return;
        }

        const dados = await previsao(codigoParada, codigoLinha);

        await delay(2000);
        await chat.sendStateTyping();
        await delay(2500);

        if (!dados.p || !dados.p.l.length) {
            await client.sendMessage(msg.from, `❌ Nenhuma previsão encontrada.`);
        } else {
            let resposta = `⏳ *Previsão de chegada na parada ${dados.p.np}:*\n\n`;
            dados.p.l.forEach(linha => {
                linha.vs.forEach(v => {
                    resposta += `• Linha ${linha.c} → Chegada prevista: ${v.t}\n`;
                });
            });
            await client.sendMessage(msg.from, resposta);
        }

        await enviarMenu(chat);
    }

    // === OPÇÃO 5 - Posição ===
    if (msg.body.startsWith('5 ') && msg.from.endsWith('@c.us')) {
        const codigoLinha = msg.body.replace('5 ', '').trim();
        const dados = await posicoes(codigoLinha);

        await delay(2000);
        await chat.sendStateTyping();
        await delay(2500);

        if (!dados.vs || dados.vs.length === 0) {
            await client.sendMessage(msg.from, `❌ Nenhum ônibus em circulação na linha ${codigoLinha}.`);
        } else {
            let resposta = `📍 *Ônibus em circulação na linha ${codigoLinha}:*\n\n`;
            dados.vs.forEach(v => {
                resposta += `• Prefixo: ${v.p}\n  Localização: Latitude ${v.py}, Longitude ${v.px}\n  Última atualização: ${v.ta}\n\n`;
            });
            await client.sendMessage(msg.from, resposta);
        }

        await enviarMenu(chat);
    }
});

client.initialize();
