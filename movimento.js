if ("IntersectionObserver" in window) {
    const movimentoPermitido = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const observador = new IntersectionObserver((entradas) => {
        for (const { target: projeto, isIntersecting } of entradas) {
            if (!isIntersecting) continue;

            observador.unobserve(projeto);
            if (movimentoPermitido.matches && !projeto.matches(":focus-within")) {
                projeto.classList.add("projeto-entrando");
            }
        }
    });

    for (const projeto of document.querySelectorAll(".grade article")) {
        if (projeto.getBoundingClientRect().top < window.innerHeight) continue;

        projeto.addEventListener("animationend", limparAnimacao);
        projeto.addEventListener("animationcancel", limparAnimacao);
        observador.observe(projeto);
    }

    function limparAnimacao(evento) {
        if (evento.target === evento.currentTarget && evento.animationName === "revelar-projeto") {
            evento.currentTarget.classList.remove("projeto-entrando");
        }
    }
}
