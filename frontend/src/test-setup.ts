// Pre svih testova: aplikacija je na srpskom, bez obzira na jezik okruženja u kome se testovi pokreću.
localStorage.setItem('probus.jezik', 'sr');
// Svaki test fajl počinje bez omiljenih mesta (FZ-14).
localStorage.removeItem('miliarium.omiljena');
