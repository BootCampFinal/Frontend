import "@testing-library/jest-dom/vitest";

// jsdom에는 <dialog>를 여닫는 함수가 없다
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
