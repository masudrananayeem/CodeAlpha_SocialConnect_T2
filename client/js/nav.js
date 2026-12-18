// Route "token": lets async pages detect that the user already navigated elsewhere
let id = 0;
export const bumpToken = () => ++id;
export const currentToken = () => id;
