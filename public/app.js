const form = document.getElementById("report-form");
const message = document.getElementById("form-message");
const list = document.getElementById("item-list");
const emptyMessage = document.getElementById("empty-message");
const dateInput = form?.querySelector('input[name="date"]');

if (dateInput) {
    const current = new Date();
    const localDate = [
        current.getFullYear(),
        String(current.getMonth() + 1).padStart(2, "0"),
        String(current.getDate()).padStart(2, "0")
    ].join("-");

    dateInput.max = localDate;
}

// Level 3 support work (photos), see ai-disclosure/malachi-flynn.md.
// The photo description is only required once a photo has been chosen.
const photoInput = form?.querySelector('input[name="photo"]');
const photoAltInput = form?.querySelector('input[name="photoAlt"]');
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

if (photoInput && photoAltInput) {
    photoInput.addEventListener("change", () => {
        photoAltInput.required = photoInput.files.length > 0;
    });
}

if (form) {
    form.addEventListener("submit", async (event) => {
        event.preventDefault(); //stop the page from reloading
        // Sent as multipart form data (not JSON) so the photo file can come along.
        const formInfo = new FormData(form);
        const photo = formInfo.get("photo");
        if (photo instanceof File && photo.size === 0) {
            formInfo.delete("photo"); // no file chosen
        } else if (photo instanceof File && photo.size > MAX_PHOTO_BYTES) {
            message.textContent = "Photo must be 5 MB or smaller.";
            return;
        }
        let response;
        try{
            response = await fetch(form.dataset.endpoint,
                {
                    method: "POST",
                    body: formInfo
                }
            );
        } catch {
            message.textContent = "Could not reach the server.";
            return;
        }
        let result = {};
        try {
            result = await response.json();
        } catch {
            // not JSON, the general message below is used
        }
        if (!response.ok) {
            message.textContent = result.error || "Something went wrong. Please try again.";
            return;
        }
        message.textContent = ""; //no error means empty message
        if (emptyMessage) {
            emptyMessage.remove();
        }
        form.reset();
        if (photoAltInput) {
            photoAltInput.required = false;
        }

        const newItem = createItem(result);
        list.prepend(newItem);
        htmx.process(newItem);
    });
}

// HTMX doesn't swap on an error, so the item stays put. Show the server's error
// (like a 403 "You can only delete lost items you posted") so the click doesn't look like it did nothing.
document.addEventListener("htmx:afterRequest", (event) => {
    if (!message) {
        return;
    }
    if (event.detail.successful) {
        message.textContent = "";
        return;
    }
    let error = "Something went wrong. Please try again.";
    try {
        error = JSON.parse(event.detail.xhr.responseText).error || error;
    } catch {
        // response wasn't JSON, keep the general message
    }
    message.textContent = error;
});

function createItem(item) {
    const li = document.createElement("li");
    li.className = "relative flex min-w-0 flex-col gap-1 border border-tag-edge bg-tag p-4 wrap-anywhere [clip-path:polygon(1.25rem_0,100%_0,100%_100%,0_100%,0_1.25rem)]";
    const hole = document.createElement("span");
    hole.setAttribute("aria-hidden", "true");
    hole.className = "absolute top-5 left-4 size-3 rounded-full bg-page";
    li.append(hole);
    const h3 = document.createElement("h3");
    h3.className = "pl-5 text-xl font-bold";
    h3.textContent = item.title;
    li.append(h3);
    // Level 3 support work (photos): same markup as the cards in views/lost.ejs and found.ejs
    if (item.photoUrl) {
        const img = document.createElement("img");
        img.src = item.photoUrl;
        img.alt = item.photoAlt || "";
        img.loading = "lazy";
        img.className = "my-1 aspect-[4/3] w-full rounded border border-tag-edge bg-white object-cover";
        li.append(img);
    } else {
        const noPhoto = document.createElement("p");
        noPhoto.className = "my-1 flex h-20 w-full items-center justify-center rounded border border-dashed border-tag-edge text-sm";
        noPhoto.textContent = "No photo";
        li.append(noPhoto);
    }
    const addLine = (text, className = "") => {
        const p = document.createElement("p");
        p.className = className;
        p.textContent = text;
        li.append(p);
    };
    addLine("Category: " + item.category);
    if (item.description) {
        addLine("Description: " + item.description);
    }
    addLine("Location: " + item.location);
    addLine("Date: " + new Date(item.date).toLocaleDateString("en-US", { timeZone: "UTC" }));
    addLine("Contact name: " + item.contactName);
    addLine("Contact email: " + item.contactEmail, "mb-2");
    const button = document.createElement("button"); 
    button.type = "button";
    button.className = "mt-auto cursor-pointer self-start rounded border border-maroon px-3 py-1.5 font-medium text-maroon hover:bg-maroon hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon";
    button.textContent = "Delete";
    button.setAttribute("hx-delete", form.dataset.endpoint + "/" + item._id);
    button.setAttribute("hx-target", "closest li");
    button.setAttribute("hx-swap", "outerHTML");
    button.setAttribute("hx-confirm", "Delete this item?");
    li.append(button);
    return li;
}

document.body.addEventListener("htmx:beforeSwap", (event) => {
    const itm = event.detail.target;
    if (!event.detail.shouldSwap || event.detail.isError) return;
    if (!itm.matches("#item-list > li")) return;
    const nextFocus =
        itm.nextElementSibling?.querySelector("button") ||
        itm.previousElementSibling?.querySelector("button") ||
        form?.querySelector("input")
    setTimeout(() => {
        if (!itm.isConnected) {
            nextFocus?.focus();
        }

    }, 100);

});