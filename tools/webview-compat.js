// WebView 37 ships with promises and dialogs but no fetch or closest.
(function () {
    if (!window.fetch) window.fetch = function (url) {
        return new Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            xhr.open("GET", url, true);
            xhr.onload = function () {
                resolve({
                    ok: xhr.status >= 200 && xhr.status < 300,
                    json: function () { return JSON.parse(xhr.responseText); },
                    text: function () { return xhr.responseText; }
                });
            };
            xhr.onerror = function () { reject(new Error(url)); };
            xhr.send();
        });
    };
    if (!Element.prototype.closest) Element.prototype.closest = function (selector) {
        var element = this;
        while (element) {
            if (element.webkitMatchesSelector(selector)) return element;
            element = element.parentElement;
        }
        return null;
    };
    if (!window.CSS) window.CSS = {};
    if (!CSS.escape) CSS.escape = function (id) {
        return String(id).replace(/[^a-zA-Z0-9_-]/g, function (c) { return "\\" + c; });
    };
    if (!NodeList.prototype.forEach) NodeList.prototype.forEach = Array.prototype.forEach;
}());
