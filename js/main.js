document.addEventListener("DOMContentLoaded", () => {
    const btnDashboardRutinas = document.querySelector('[data-action="rutinas"]');

    if (btnDashboardRutinas) {
        btnDashboardRutinas.addEventListener("click", () => {
            window.location.href = "rutinas.html";
        });
    }

    const btnDetalleRodilla = document.querySelector('[data-detail="rodilla"]');

    if (btnDetalleRodilla) {
        btnDetalleRodilla.addEventListener("click", () => {
            window.location.href = "detallerutina.html";
        });
    }

    const btnHacerEjercicio = document.querySelector('[data-action="hacer-ejercicios"]');

    if(btnHacerEjercicio) {
        btnHacerEjercicio.addEventListener("click", () => {
            window.location.href = "deteccionMovimiento.html";
        });
    }
});