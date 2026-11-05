// Import custom elements - each is slide content in the carousel
import { HomePage } from "../pages/home.js";
import { StoryPage } from "../pages/story.js"
import { PhotosPage } from "../pages/photos.js";

// Create references to nav elements
const brand = document.querySelector(".navbar-brand");
brand.href = "#Home";

const navBar = document.querySelector(".navbar-nav");

// Create references to carousel elements
const carousel = document.querySelector(".carousel");
const innerCarousel = carousel.querySelector(".carousel-inner");

// Create bootstrap carousel class
// Get references to all custom element templates
const bsCarousel = bootstrap.Carousel.getOrCreateInstance(carousel);
const templates = document.querySelectorAll("template[id$='page']");

// Put all custom elements in an array
const pages = [
    HomePage,
    StoryPage,
    PhotosPage
];

// Create onLoad handler for when the page loads
// If there's a valid hash, the carousel will slide to that page
function onLoad(){
    const hash = location.hash;
    if(!hash) return;

    const pageIndex = Array
        .from([...templates].keys())
        .find(i => templates[i].id.split("-")[0] === hash.split("#")[1].toLowerCase());
    
    if(pageIndex) bsCarousel.to(pageIndex);
};

// Add the onLoad handler
document.addEventListener("DOMContentLoaded", onLoad);

// Define each custom element and append each template's content to it
// Create the element and append it to the carousel
// Create a nav item that will slide to the element when clicked
templates.forEach((template, i) => {
    customElements.define(template.id, pages[i]);

    const carouselPage = document.createElement(template.id);
    carouselPage.classList.add("carousel-item");

    const templateClone = template.content.cloneNode(true);
    carouselPage.append(templateClone);

    innerCarousel.append(carouselPage);
    if(i === 0) return brand.onclick = () => bsCarousel.to(i);

    const pageNav = document.createElement("li");
    pageNav.classList.add("nav-item");

    pageNav.onclick = () => bsCarousel.to(i);

    let [title] = template.id.split("-");
    title = title[0].toUpperCase() + title.slice(1);

    pageNav.innerHTML = `<a class="nav-link" aria-current="page" href="#${title}">${title}</a>`;
    navBar.append(pageNav);
});

// Make the first slide content active
innerCarousel.children[0].classList.add("active");

// Get references to the footer and footer images
const footer = document.querySelector("footer");
const footerImgs = footer.querySelectorAll("img");

// Define slide function to change the footer image depending on which slide is active
function slideFooter(e){
    if(e.to === 0){
        footerImgs[0].classList.remove("d-none");
        footerImgs[1].classList.add("d-none");
    } else {
        footerImgs[0].classList.add("d-none");
        footerImgs[1].classList.remove("d-none");
    };
};

carousel.addEventListener("slide.bs.carousel", slideFooter);