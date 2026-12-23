// Mejoras opcionales: sin JavaScript las guías se leen igual.
(() => {
    // Mismo ajuste que la aplicación: 'light', 'dark' o 'system', en la clave bia-theme.
    const root = document.documentElement;
    const boton = document.querySelector('.tema');
    const oscuro = () => root.classList.contains('s84-dark') || (!root.classList.contains('s84-light') && matchMedia('(prefers-color-scheme: dark)').matches);
    const rotular = () => (boton.textContent = oscuro() ? 'Claro' : 'Oscuro');
    const poner = (modo) => {
        root.classList.toggle('s84-dark', modo === 'dark');
        root.classList.toggle('s84-light', modo === 'light');
        rotular();
    };

    boton.hidden = false;
    boton.setAttribute('aria-label', 'Cambiar entre tema claro y oscuro');
    rotular();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', rotular);
    boton.addEventListener('click', () => {
        const modo = oscuro() ? 'light' : 'dark';
        poner(modo);
        try { localStorage.setItem('bia-theme', modo); } catch { /* sin almacenamiento */ }
    });

    // En pantallas estrechas el menú y las tablas se desplazan: deja a la vista la guía actual y
    // permite recorrer las tablas con el teclado.
    const guias = document.querySelector('.guias');
    const actualGuia = guias.querySelector('[aria-current]');
    guias.scrollLeft = actualGuia.offsetLeft - guias.offsetLeft - 16;
    document.querySelectorAll('.tabla, .lienzo').forEach((t) => { if (t.scrollWidth > t.clientWidth) t.tabIndex = 0; });

    // Copiar bloques de código
    document.querySelectorAll('main pre').forEach((pre) => {
        const caja = document.createElement('div');
        const copiar = document.createElement('button');
        caja.className = 'bloque';
        copiar.className = 'copiar';
        copiar.type = 'button';
        copiar.textContent = 'Copiar';
        pre.tabIndex = 0;
        pre.replaceWith(caja);
        caja.append(pre, copiar);
        copiar.addEventListener('click', async () => {
            const texto = pre.textContent.trim();
            try {
                await navigator.clipboard.writeText(texto);
                copiar.textContent = 'Copiado';
            } catch {
                getSelection().selectAllChildren(pre);
                copiar.textContent = 'Selección lista';
            }
            setTimeout(() => (copiar.textContent = 'Copiar'), 1600);
        });
    });

    // Índice: abierto en escritorio, plegado en móvil, y con la sección visible marcada
    const detalles = document.querySelector('.indice details');
    if (!detalles) return;
    const estrecho = matchMedia('(max-width: 960px)');
    const ajustar = () => (detalles.open = !estrecho.matches);
    ajustar();
    estrecho.addEventListener('change', ajustar);

    const enlaces = [...detalles.querySelectorAll('a')];
    const destinos = enlaces.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    let actual;
    const marcar = () => {
        let i = destinos.findLastIndex((d) => d && d.getBoundingClientRect().top < 140);
        if (i < 0) i = 0;
        if (enlaces[i] === actual) return;
        actual?.classList.remove('activo');
        actual = enlaces[i];
        actual.classList.add('activo');
        if (!estrecho.matches) actual.scrollIntoView({ block: 'nearest' });
    };
    addEventListener('scroll', () => requestAnimationFrame(marcar), { passive: true });
    marcar();
})();
