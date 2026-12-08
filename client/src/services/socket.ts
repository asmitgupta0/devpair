import { API_BASE_URL } from "../config";
import { io } from "socket.io-client";

const socket = io(`${API_BASE_URL}`);

socket.connect();

socket.on("connect", () => {
  console.log("New socket connection!", socket.connected);
});
socket.on("disconnect", () => {
  console.log("Socket disconnected!", socket.connected);
});

export default socket;
