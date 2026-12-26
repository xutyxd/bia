// Mejoras opcionales: sin JavaScript las guías se leen igual.
(() => {
    const textos = document.documentElement.lang === 'en'
        ? { claro: 'Light', oscuro: 'Dark', tema: 'Switch between light and dark theme', copiar: 'Copy', copiado: 'Copied', seleccion: 'Selected' }
        : { claro: 'Claro', oscuro: 'Oscuro', tema: 'Cambiar entre tema claro y oscuro', copiar: 'Copiar', copiado: 'Copiado', seleccion: 'Selección lista' };

    // Mismo ajuste que la aplicación: 'light', 'dark' o 'system', en la clave bia-theme.
    const root = document.documentElement;
    const boton = document.querySelector('.tema');
    const oscuro = () => root.classList.contains('ll-dark') || (!root.classList.contains('ll-light') && matchMedia('(prefers-color-scheme: dark)').matches);
    const rotular = () => (boton.textContent = oscuro() ? textos.claro : textos.oscuro);
    const poner = (modo) => {
        root.classList.toggle('ll-dark', modo === 'dark');
        root.classList.toggle('ll-light', modo === 'light');
        rotular();
    };

    boton.hidden = false;
    boton.setAttribute('aria-label', textos.tema);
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
        copiar.textContent = textos.copiar;
        pre.tabIndex = 0;
        pre.replaceWith(caja);
        caja.append(pre, copiar);
        copiar.addEventListener('click', async () => {
            const texto = pre.textContent.trim();
            try {
                await navigator.clipboard.writeText(texto);
                copiar.textContent = textos.copiado;
                copiar.classList.add('copiar--hecho');
            } catch {
                getSelection().selectAllChildren(pre);
                copiar.textContent = textos.seleccion;
            }
            setTimeout(() => {
                copiar.textContent = textos.copiar;
                copiar.classList.remove('copiar--hecho');
            }, 1600);
        });
    });

    // Una luz recorre las líneas de un esquema, en orden, cada vez que entra en pantalla
    const vista = new IntersectionObserver((entradas) => entradas.forEach(({ target, isIntersecting }) => target.classList.toggle('lienzo--vivo', isIntersecting)), { threshold: 0.6 });
    document.querySelectorAll('.lienzo').forEach((lienzo) => {
        lienzo.querySelectorAll('.linea[marker-end]').forEach((linea, orden) => {
            const luz = linea.cloneNode();
            luz.setAttribute('class', 'luz');
            luz.setAttribute('pathLength', 100);
            luz.removeAttribute('marker-end');
            luz.style.setProperty('--orden', orden);
            linea.after(luz);
        });
        vista.observe(lienzo);
    });

    // Índice: abierto en escritorio, plegado en móvil, y con la sección visible marcada
    const detalles = document.querySelector('.indice details');
    if (!detalles) return;
    const estrecho = matchMedia('(max-width: 960px)');
    const ajustar = () => (detalles.open = !estrecho.matches);
    ajustar();
    estrecho.addEventListener('change', ajustar);

    // Una sola línea, que va de una sección a otra
    const linea = document.createElement('span');
    linea.className = 'indice__linea';
    detalles.append(linea);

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
        linea.style.height = actual.offsetHeight + 'px';
        linea.style.transform = `translateY(${actual.offsetTop}px)`;
        if (!estrecho.matches) actual.scrollIntoView({ block: 'nearest' });
    };
    addEventListener('scroll', () => requestAnimationFrame(marcar), { passive: true });
    marcar();
})();
