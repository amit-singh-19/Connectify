/**
 * @file main.js
 * @description Global utilities for Connectify.
 * Handles sidebar toggling and any shared behaviors across pages.
 */

(function ($) {
  "use strict";

  // Sidebar toggle for mobile view (if needed on other pages)
  $("#sidebarCollapse").on("click", function () {
    $("#sidebar").toggleClass("active");
  });

})(jQuery);
