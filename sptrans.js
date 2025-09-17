const axios = require('axios');

const BASE_URL = "https://api.olhovivo.sptrans.com.br/v2.1";
const TOKEN = "S13d1a011d81cb789e6d67db8515661f05875f72abeb479dfdac1324bcc1e19e1"; // substitua pelo token da SPTrans

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true
});

async function autenticar() {
  const res = await api.post(`/Login/Autenticar?token=${TOKEN}`);
  if (res.data === true) {
    console.log("✅ Autenticado na API SPTrans");
  } else {
    throw new Error("❌ Erro ao autenticar na API SPTrans");
  }
}

async function buscarLinha(termo) {
  const res = await api.get(`/Linha/Buscar?termosBusca=${encodeURIComponent(termo)}`);
  return res.data;
}

async function buscarParadasPorLinha(codigoLinha) {
  const res = await api.get(`/Parada/BuscarParadasPorLinha?codigoLinha=${codigoLinha}`);
  return res.data;
}

async function previsao(codigoParada, codigoLinha) {
  const res = await api.get(`/Previsao?codigoParada=${codigoParada}&codigoLinha=${codigoLinha}`);
  return res.data;
}

async function posicoes(codigoLinha) {
  const res = await api.get(`/Posicao?codigoLinha=${codigoLinha}`);
  return res.data;
}

module.exports = { autenticar, buscarLinha, buscarParadasPorLinha, previsao, posicoes };
