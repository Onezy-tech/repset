export const smoothScrollTo = (elementId: string, offset: number = 0) => {
    const element = document.getElementById(elementId);
    if (element) {
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - offset;

        window.scrollTo({
            top: offsetPosition,
            behavior: "smooth",
        });
    }
};

export const initializeSmoothScrolling = () => {
    // Add smooth scrolling to all anchor links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", function (this: HTMLAnchorElement, e) {
            e.preventDefault();
            const href = this.getAttribute("href");
            if (href && href.startsWith("#")) {
                const targetId = href.substring(1);
                smoothScrollTo(targetId, 0); // 120px offset for fixed headers
            }
        });
    });

    // Add smooth scroll behavior to the document
    if (typeof document !== "undefined") {
        document.documentElement.style.scrollBehavior = "smooth";
    }
};
