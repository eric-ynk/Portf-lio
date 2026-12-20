const visualizador = document.querySelector(".visualizador");

if (typeof visualizador?.showModal === "function") {
    const titulo = visualizador.querySelector("#visualizador-titulo");
    const moldura = visualizador.querySelector(".visualizador-imagem");
    const erro = visualizador.querySelector(".visualizador-erro");
    const original = visualizador.querySelector(".visualizador-original");
    let capturaAtiva;
    let pressionouFora = false;

    for (const captura of document.querySelectorAll(".captura-projeto")) {
        captura.addEventListener("click", (evento) => {
            if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;

            const previa = captura.querySelector("img");
            const foto = new Image(Number(previa.getAttribute("width")), Number(previa.getAttribute("height")));
            foto.alt = previa.alt;
            foto.addEventListener("error", () => {
                if (foto.parentElement !== moldura) return;
                foto.remove();
                erro.hidden = false;
            }, { once: true });

            capturaAtiva = captura;
            titulo.textContent = captura.closest("article").querySelector("h3").textContent;
            original.href = captura.href;
            erro.hidden = true;
            moldura.replaceChildren(foto);
            foto.src = captura.href;
            visualizador.showModal();
            evento.preventDefault();
        });
    }

    visualizador.addEventListener("pointerdown", (evento) => {
        pressionouFora = evento.target === visualizador;
    });

    visualizador.addEventListener("click", (evento) => {
        if (pressionouFora && evento.target === visualizador) visualizador.close();
        pressionouFora = false;
    });

    visualizador.addEventListener("close", () => {
        pressionouFora = false;
        if (!visualizador.open) capturaAtiva?.focus({ preventScroll: true });
    });
}
