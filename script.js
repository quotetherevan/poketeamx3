const pokemonListDiv = document.getElementById('pokemon-list');
const searchInput = document.getElementById('pokemon-search');
const typeFiltersDiv = document.getElementById('type-filters');
const generationFiltersDiv = document.getElementById('generation-filters');
const pokemonCountDisplay = document.getElementById('pokemon-count-display');
const teamDisplayDiv = document.getElementById('team-display');

const megaPrimalFilter = document.getElementById('mega-primal-filter');

const presetNameInput = document.getElementById('preset-name');
const savePresetBtn = document.getElementById('save-preset-btn');
const presetsSelect = document.getElementById('presets-select');
const loadPresetBtn = document.getElementById('load-preset-btn');
const deletePresetBtn = document.getElementById('delete-preset-btn');

let allPokemon = [];
let allGenerations = [];
let team = [null, null, null];

// --- Core Functions ---

/**
 * Fetches all Pokémon and generations from the PokeAPI, including special forms.
 */
async function fetchAllData() {
    try {
        const pokemonListResponse = await fetch('https://pokeapi.co/api/v2/pokemon?limit=1300');
        const pokemonListData = await pokemonListResponse.json();

        const generationsResponse = await fetch('https://pokeapi.co/api/v2/generation');
        const generationsData = await generationsResponse.json();
        allGenerations = generationsData.results;

        const pokemonPromises = pokemonListData.results.map(p => fetch(p.url).then(res => res.json()));
        let fetchedPokemon = await Promise.all(pokemonPromises);

        // Fetch all Mega and Primal forms
        const megaPrimalNames = await fetchMegaPrimalNames();
        const megaPrimalPromises = megaPrimalNames.map(name => fetch(`https://pokeapi.co/api/v2/pokemon/${name}`).then(res => res.json()));
        const megaPrimalPokemon = await Promise.all(megaPrimalPromises);

        // Combine the initial list with the new forms
        allPokemon = [...fetchedPokemon, ...megaPrimalPokemon];

        const typesResponse = await fetch('https://pokeapi.co/api/v2/type');
        const typesData = await typesResponse.json();

        populateTypeFilters(typesData.results);
        populateGenerationFilters();
        filterPokemon();
        updateTeamDisplay();
        populatePresetsDropdown();

    } catch (error) {
        console.error("Error fetching data:", error);
        pokemonListDiv.innerHTML = '<p>Failed to load data. Please check your network and try again.</p>';
    }
}

/**
 * Fetches the names of all Mega and Primal Pokémon.
 */
async function fetchMegaPrimalNames() {
    // A manually maintained list is the most reliable way to get all these names
    // as there's no single API endpoint for them.
    return [
        "venusaur-mega", "charizard-mega-x", "charizard-mega-y", "blastoise-mega",
        "alakazam-mega", "gengar-mega", "kangaskhan-mega", "pinsir-mega",
        "gyarados-mega", "aerodactyl-mega", "mewtwo-mega-x", "mewtwo-mega-y",
        "ampharos-mega", "scizor-mega", "heracross-mega", "houndoom-mega",
        "tyranitar-mega", "blaziken-mega", "swampert-mega", "sceptile-mega",
        "sableye-mega", "mawile-mega", "aggron-mega", "medicham-mega",
        "manectric-mega", "sharpedo-mega", "camerupt-mega", "altaria-mega",
        "absol-mega", "glalie-mega", "salamence-mega", "metagross-mega",
        "latias-mega", "latios-mega", "rayquaza-mega", "kyogre-primal",
        "groudon-primal", "audino-mega", "gallade-mega", "diancie-mega",
        "abomasnow-mega", "lopunny-mega", "lucario-mega", "gardevoir-mega",
        "garchomp-mega", "banette-mega", "beedrill-mega"
    ];
}

/**
 * Dynamically creates and populates the generation checkboxes,
 * and checks them by default.
 */
async function populateGenerationFilters() {
    for (const gen of allGenerations) {
        const genResponse = await fetch(gen.url);
        const genData = await genResponse.json();

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `gen-${genData.id}`;
        checkbox.value = genData.id;
        checkbox.name = 'generation';
        checkbox.checked = true;

        const label = document.createElement('label');
        label.htmlFor = `gen-${genData.id}`;
        label.textContent = `Gen ${genData.id}`;
        
        // Wrap the checkbox and label in a div
        const wrapper = document.createElement('div');
        wrapper.className = 'filter-item';
        wrapper.appendChild(checkbox);
        wrapper.appendChild(label);

        generationFiltersDiv.appendChild(wrapper);

        checkbox.addEventListener('change', filterPokemon);
    }
}

/**
 * Dynamically creates and populates the type checkboxes.
 */
function populateTypeFilters(types) {
    const activeTypes = new Set();
    allPokemon.forEach(pokemon => {
        pokemon.types.forEach(typeInfo => {
            activeTypes.add(typeInfo.type.name);
        });
    });

    types.forEach(type => {
        if (activeTypes.has(type.name)) {
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `type-${type.name}`;
            checkbox.value = type.name;
            checkbox.name = 'type';

            const label = document.createElement('label');
            label.htmlFor = `type-${type.name}`;
            label.textContent = type.name.charAt(0).toUpperCase() + type.name.slice(1);
            
            // Wrap the checkbox and label in a div
            const wrapper = document.createElement('div');
            wrapper.className = 'filter-item';
            wrapper.appendChild(checkbox);
            wrapper.appendChild(label);

            typeFiltersDiv.appendChild(wrapper);

            checkbox.addEventListener('change', filterPokemon);
        }
    });
}

/**
 * Renders Pokémon cards in the list container and updates the count display.
 */
function displayPokemon(pokemonToDisplay) {
    pokemonListDiv.innerHTML = '';
    pokemonCountDisplay.textContent = `Displaying ${pokemonToDisplay.length} Pokémon`;

    if (pokemonToDisplay.length === 0) {
        pokemonListDiv.innerHTML = '<p>No Pokémon found matching your criteria.</p>';
        return;
    }

    pokemonToDisplay.forEach(pokemon => {
        const card = document.createElement('div');
        card.classList.add('pokemon-card');
        card.dataset.name = pokemon.name;

        const img = document.createElement('img');
        img.src = pokemon.sprites.front_default;
        img.alt = pokemon.name;

        const name = document.createElement('p');
        name.textContent = pokemon.name;

        card.appendChild(img);
        card.appendChild(name);

        card.addEventListener('click', () => addPokemonToTeam(pokemon));

        pokemonListDiv.appendChild(card);
    });
}

/**
 * Filters the main Pokémon array based on the current search, type, and generation filters.
 */
function filterPokemon() {
    const searchTerm = searchInput.value.toLowerCase();

    const checkedTypes = Array.from(document.querySelectorAll('#type-filters input[type="checkbox"]:checked')).map(cb => cb.value);
    const checkedGens = Array.from(document.querySelectorAll('#generation-filters input[type="checkbox"]:checked')).map(cb => parseInt(cb.value));

    const showMegaPrimal = megaPrimalFilter.checked;

    const filtered = allPokemon.filter(pokemon => {
        const nameMatch = pokemon.name.includes(searchTerm);

        const typeMatch = checkedTypes.length === 0 || checkedTypes.every(type => pokemon.types.some(t => t.type.name === type));

        const isMegaPrimal = pokemon.name.includes('-mega') || pokemon.name.includes('-primal');

        let genMatch = false;

        // If the Pokémon is a Mega/Primal form, it bypasses the generation filter.
        if (isMegaPrimal) {
            genMatch = true;
        } else {
            // Otherwise, it must match a checked generation.
            const pokemonGen = getPokemonGeneration(pokemon.id);
            genMatch = checkedGens.length === 0 || checkedGens.includes(pokemonGen);
        }

        let formMatch = false;

        if (showMegaPrimal) {
            formMatch = isMegaPrimal;
        } else {
            formMatch = !isMegaPrimal;
        }

        return nameMatch && typeMatch && genMatch && formMatch;
    });

    displayPokemon(filtered);
}

/**
 * Determines the generation of a Pokémon based on its ID.
 */
function getPokemonGeneration(id) {
    if (id >= 1 && id <= 151) return 1;
    if (id >= 152 && id <= 251) return 2;
    if (id >= 252 && id <= 386) return 3;
    if (id >= 387 && id <= 493) return 4;
    if (id >= 494 && id <= 649) return 5;
    if (id >= 650 && id <= 721) return 6;
    if (id >= 722 && id <= 809) return 7;
    if (id >= 810 && id <= 905) return 8;
    if (id >= 906 && id <= 1017) return 9;
    return -1;
}

/**
 * Adds a selected Pokémon to the team and saves to localStorage.
 */
function addPokemonToTeam(pokemon) {
    const firstEmptySlot = team.findIndex(slot => slot === null);

    if (firstEmptySlot !== -1) {
        team[firstEmptySlot] = {
            name: pokemon.name,
            img: pokemon.sprites.front_default,
            types: pokemon.types.map(t => t.type.name) // Save the type names
        };
        saveTeam();
        updateTeamDisplay();
    } else {
        alert("Your team is full! You can remove a Pokémon from the display to add a new one.");
    }
}

/**
 * Removes a Pokémon from the team by its slot index.
 */
function removePokemonFromTeam(index) {
    team[index] = null;
    saveTeam();
    updateTeamDisplay();
}

/**
 * Updates the visual representation of the team on the controller page.
 */
function updateTeamDisplay() {
    team.forEach((pokemon, index) => {
        const teamSlot = teamDisplayDiv.querySelector(`[data-index="${index}"]`);

        teamSlot.innerHTML = '';
        teamSlot.classList.remove('filled');
        teamSlot.style.position = 'relative';

        if (pokemon) {
            teamSlot.classList.add('filled');

            const img = document.createElement('img');
            img.src = pokemon.img;
            img.alt = pokemon.name;

            const name = document.createElement('p');
            name.textContent = pokemon.name;

            const removeBtn = document.createElement('button');
            removeBtn.classList.add('remove-btn');
            removeBtn.textContent = 'X';
            removeBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                removePokemonFromTeam(index);
            });

            teamSlot.appendChild(img);
            teamSlot.appendChild(name);
            teamSlot.appendChild(removeBtn);
        } else {
            teamSlot.textContent = `Slot ${index + 1}`;
        }
    });
}

/**
 * Saves the current state of the 'team' array to localStorage.
 */
function saveTeam() {
    localStorage.setItem('pokemonTeam', JSON.stringify(team));
}

// --- Presets Functions ---

/**
 * Saves the current team as a named preset.
 */
function savePreset() {
    const presetName = presetNameInput.value.trim();
    if (!presetName) {
        alert("Please enter a name for your team preset.");
        return;
    }
    if (team.some(p => p === null)) {
        alert("Your team must have 3 Pokémon to be saved as a preset.");
        return;
    }

    let presets = JSON.parse(localStorage.getItem('pokemonPresets')) || {};
    presets[presetName] = team;
    localStorage.setItem('pokemonPresets', JSON.stringify(presets));
    alert(`Team "${presetName}" saved!`);
    presetNameInput.value = '';
    populatePresetsDropdown();
}

/**
 * Populates the dropdown menu with saved presets.
 */
function populatePresetsDropdown() {
    presetsSelect.innerHTML = '<option value="">Select a Preset</option>';
    let presets = JSON.parse(localStorage.getItem('pokemonPresets')) || {};
    for (const name in presets) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        presetsSelect.appendChild(option);
    }
}

/**
 * Loads a selected preset and updates the current team.
 */
function loadPreset() {
    const presetName = presetsSelect.value;
    if (!presetName) {
        alert("Please select a preset to load.");
        return;
    }

    const presets = JSON.parse(localStorage.getItem('pokemonPresets')) || {};
    if (presets[presetName]) {
        team = presets[presetName];
        saveTeam();
        updateTeamDisplay();
        alert(`Team "${presetName}" loaded!`);
    } else {
        alert("Preset not found.");
    }
}

/**
 * Deletes a selected preset from localStorage.
 */
function deletePreset() {
    const presetName = presetsSelect.value;
    if (!presetName) {
        alert("Please select a preset to delete.");
        return;
    }

    if (confirm(`Are you sure you want to delete the preset "${presetName}"?`)) {
        let presets = JSON.parse(localStorage.getItem('pokemonPresets')) || {};
        delete presets[presetName];
        localStorage.setItem('pokemonPresets', JSON.stringify(presets));
        alert(`Preset "${presetName}" deleted.`);
        populatePresetsDropdown();
        presetsSelect.value = '';
    }
}

// --- Initialization ---

const storedTeam = localStorage.getItem('pokemonTeam');
if (storedTeam) {
    team = JSON.parse(storedTeam);
}

searchInput.addEventListener('input', filterPokemon);
megaPrimalFilter.addEventListener('change', filterPokemon);
savePresetBtn.addEventListener('click', savePreset);
loadPresetBtn.addEventListener('click', loadPreset);
deletePresetBtn.addEventListener('click', deletePreset);

fetchAllData();