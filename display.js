const pokemonSlots = document.querySelectorAll('.pokemon-slot');

const typeColors = {
    normal: '#A8A77A',
    fire: '#EE8130',
    water: '#6390F0',
    electric: '#F7D02C',
    grass: '#7AC74C',
    ice: '#96D9D6',
    fighting: '#C22E28',
    poison: '#A33EA1',
    ground: '#E2BF65',
    flying: '#A98FF3',
    psychic: '#F95587',
    bug: '#A6B91A',
    rock: '#B6A136',
    ghost: '#735797',
    dragon: '#6F35FC',
    dark: '#705746',
    steel: '#B7B7CE',
    fairy: '#D685AD'
};

function updateDisplay() {
    const team = JSON.parse(localStorage.getItem('pokemonTeam'));

    pokemonSlots.forEach((slot, index) => {
        const pokemon = team[index];
        slot.innerHTML = '';
        slot.className = 'pokemon-slot';

        if (pokemon) {
            const img = document.createElement('img');
            img.src = pokemon.img;
            img.alt = pokemon.name;

            const name = document.createElement('h2');
            name.textContent = pokemon.name;

            const typesText = document.createElement('p');
            typesText.textContent = pokemon.types.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(' / ');
            
            slot.appendChild(img);
            slot.appendChild(name);
            slot.appendChild(typesText);
            
            // Apply single or dual-type colors
            if (pokemon.types.length === 1) {
                slot.classList.add(`type-${pokemon.types[0]}`);
            } else if (pokemon.types.length === 2) {
                const [type1, type2] = pokemon.types.sort();
                const combinedClass = `type-${type1}.type-${type2}`;
                
                // Check for a pre-defined gradient class
                if (document.querySelector(`.pokemon-slot.${combinedClass}`)) {
                    slot.classList.add(combinedClass);
                } else {
                    // Create a dynamic gradient for less common combinations
                    slot.classList.add('dual-type');
                    slot.style.setProperty('--type1-color', typeColors[type1]);
                    slot.style.setProperty('--type2-color', typeColors[type2]);
                }
            }

        } else {
            slot.classList.add('empty');
        }
    });
}

// Listen for changes in localStorage from the controller
window.addEventListener('storage', updateDisplay);

// Initial display on page load
updateDisplay();