// Initialize meal option HTML strings
const mealOptions = [
    "<option>Braised Short Rib</option>",
    "<option>Organic Frenched Chicken Breast</option>",
    "<option>Grilled Atlantic Salmon</option>"
];

// Define function for sanitizing RSVP data from external Google Sheet
const sanitizer = (key, value) => typeof value === "string" ? DOMPurify.sanitize(value) : value;

// Define function for getting the RSVPs from the external Google Sheet
async function getRSVPS(){
    const response = await fetch("/get-rsvps");
    const rsvpText = await response.text();

    const rsvps = JSON
        .parse(rsvpText, sanitizer)
        .map((rsvp, i) => ({"Row": i + 2, ...rsvp}));
    
    console.log(rsvps);
    return rsvps;
};

// Get references to main page elements
const spinner = document.querySelector(".spinner-border");
const nav = document.querySelector("nav");
const main = document.querySelector("main");

// Define function for showing/hiding the loading spinner
function running(start){
    if(start){
        nav.classList.add("opacity-50");
        main.classList.add("opacity-50")
        spinner.classList.remove("d-none");
    } else {
        nav.classList.remove("opacity-50");
        main.classList.remove("opacity-50")
        spinner.classList.add("d-none");
    };
};

// Define RSVPPage custom element
export class RSVPPage extends HTMLElement {

    // Define custom element constructor
    constructor(){
        super();
    };

    /**
     * Define function when element is appended to main DOM
     * Get all guests from RSVP Google Sheet and initialize Tom Select input
     * Add click handlers for attending radio buttons
     */
    async connectedCallback(){
        console.log(this.constructor.name + " connected to DOM");

        this.rsvps = await getRSVPS();
        this.guest = {};

        const guestOptions = this.rsvps.map(rsvp => new Option(rsvp.Guest1_Full_Name));
        guestOptions.unshift(new Option());

        const guestOneSelect = this.querySelector("#guest1-name");
        guestOptions.forEach(guestOption => guestOneSelect.add(guestOption));
        
        this.rows = this.querySelectorAll(".row");

        new TomSelect(guestOneSelect, {
            create: false,
            openOnFocus: false,
            onItemRemove: () => this.guestRemoveHandler(),
            onItemAdd: guestName => this.guestSelectHandler(guestName)
        });

        const guestOneAttending = this.querySelectorAll("input[name='guest1-attending']");
        guestOneAttending.forEach(radio => radio.addEventListener("change", e => this.guestOneAttending(e)));

        const guestTwoAttending = this.querySelectorAll("input[name='guest2-attending']");
        guestTwoAttending.forEach(radio => radio.addEventListener("change", e => this.guestTwoAttending(e)));

        this.querySelector("form").onsubmit = e => this.sendRSVP(e);
    };

    /**
     * Event handler for when a guest is removed from the Tom Select input
     * Hide all inputs except for the Tom Select
     * Set guest 1 attending to No
     */
    guestRemoveHandler(){
        this.rows[1].classList.add("invisible");
        this.rows[2].classList.add("invisible");
        this.querySelector("#guest1-yes").checked = false;
        this.querySelector("#guest1-no").checked = true;
        this.querySelector("#guest2").classList.add("invisible");
        this.querySelector("#submit-rsvp").classList.add("invisible");
    };

    /**
     * Event handlder for when a guest is selected from the Tom Select input
     * Show the guest 1 attending radio buttons and submit button
     * Find the guest's plus 1 if available
     * @param {*} guestName 
     */
    guestSelectHandler(guestName){
        console.log(guestName);
        this.rows[1].classList.remove("invisible");
        this.guest = this.rsvps.find(rsvp => rsvp.Guest1_Full_Name === guestName);
        console.log(this.guest);
        this.querySelector("#submit-rsvp").classList.remove("invisible");
    };

    /**
     * Set click handler for guest 1 attending radio buttons
     * If No is clicked, hide guest 1 meal select and guest 2 inputs
     * If yes is clicked, show guest 1 meal select and add meal options
     * If yes is clicked and the guest has a plus 1, show guest 2 inputs
     * @param {*} event
     * @returns 
     */
    guestOneAttending(event){
        const mealSelects = this.querySelectorAll(".meal-select");

        if(event.target.value == "No"){
            this.rows[2].classList.add("invisible");
            this.querySelector("#guest2").classList.add("invisible");
            return mealSelects.forEach(mealSelect => mealSelect.innerHTML = "");
        };

        this.rows[2].classList.remove("invisible");
        mealSelects.forEach(mealSelect => mealSelect.innerHTML = mealOptions.join(""));

        if(this.guest.Guest2_Full_Name){
            this.querySelector("#guest2").classList.remove("invisible");
            this.querySelector("#guest2-name").value = this.guest.Guest2_Full_Name;
            this.querySelector("#guest2-yes").checked = true;
            this.querySelector("#guest2-no").checked = false;
        };
    };
    
    guestTwoAttending(e){
        const guestTwoMeal = this.querySelector("#guest2-meal");

        if(e.target.value == "No"){
            this.rows[this.rows.length - 1].classList.add("invisible");
            return guestTwoMeal.innerHTML = "";
        };

        this.rows[this.rows.length - 1].classList.remove("invisible");
        guestTwoMeal.innerHTML = mealOptions.join("");
    };

    /**
     * Define submit handler for submitting an RSVP
     * Capture form data and add meal values
     * Sanitize values and send request to update-rsvp Firebase Function
     * @param {*} event
     * @returns 
     */
    async sendRSVP(event){
        event.preventDefault();

        const formData = new FormData(event.target);
        formData.set("row", this.guest.Row);

        const { value: guest1Meal } = this.querySelector("#guest1-meal");
        const { value: guest2Meal } = this.querySelector("#guest2-meal");

        formData.set("guest1-meal", guest1Meal);
        formData.set("guest2-meal", guest2Meal);

        const rsvp = Object.fromEntries(formData.entries());
        console.log(rsvp);

        const request = {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(rsvp, sanitizer)
        };

        try {
            running(true);
            await fetch("/update-rsvp", request);
            running(false);
        }
        catch(error) {
            running(false);
            console.error(error);
            const alert = this.querySelector(".alert-danger");
            alert.classList.remove("d-none");
            return setTimeout(() => alert.classList.add("d-none"), 7500);
        };

        this.querySelector("p").classList.remove("d-none");
        event.target.classList.add("d-none");
    };
};