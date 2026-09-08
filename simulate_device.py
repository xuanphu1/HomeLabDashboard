#!/usr/bin/env python3
"""
====================================================================
 HomeLab IoT Device Simulator (ESP32 WebSocket Device Emulator)
 Giả lập thiết bị ESP32 kết nối WebSocket tới HomeLabDashboard Backend
====================================================================
"""

import sys
import os
import json
import time
import asyncio
import argparse
import threading
from datetime import datetime

# Tự động cài đặt websockets nếu máy chưa có
try:
    import websockets
except ImportError:
    print("[INIT] Chưa có thư viện 'websockets', đang tự động cài đặt...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "--user", "websockets"])
    import websockets

# Màu sắc hiển thị Terminal (ANSI escape codes)
class Colors:
    RESET = "\033[0m"
    BOLD = "\033[1m"
    GREEN = "\033[92m"
    RED = "\033[91m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    CYAN = "\033[96m"
    MAGENTA = "\033[95m"
    GRAY = "\033[90m"

def log_info(msg):
    now = datetime.now().strftime("%H:%M:%S")
    print(f"{Colors.GRAY}[{now}]{Colors.RESET} {Colors.CYAN}[INFO]{Colors.RESET} {msg}")

def log_success(msg):
    now = datetime.now().strftime("%H:%M:%S")
    print(f"{Colors.GRAY}[{now}]{Colors.RESET} {Colors.GREEN}{Colors.BOLD}[OK]{Colors.RESET} {msg}")

def log_warn(msg):
    now = datetime.now().strftime("%H:%M:%S")
    print(f"{Colors.GRAY}[{now}]{Colors.RESET} {Colors.YELLOW}[CẢNH BÁO]{Colors.RESET} {msg}")

def log_error(msg):
    now = datetime.now().strftime("%H:%M:%S")
    print(f"{Colors.GRAY}[{now}]{Colors.RESET} {Colors.RED}{Colors.BOLD}[LỖI]{Colors.RESET} {msg}")

def log_action(msg):
    now = datetime.now().strftime("%H:%M:%S")
    print(f"{Colors.GRAY}[{now}]{Colors.RESET} {Colors.MAGENTA}{Colors.BOLD}[ACTION]{Colors.RESET} {msg}")


class Esp32DeviceSimulator:
    def __init__(self, server_url: str, device_id: str, channel_names: list, ping_interval: int = 15):
        self.server_url = server_url
        self.device_id = device_id
        self.ping_interval = ping_interval
        self.channel_names = channel_names
        self.running = True
        self.ws = None
        self.active_timers = {}  # channel -> asyncio.Task

        # Trạng thái ban đầu của các relay (kênh)
        self.channels = {
            name: {
                "state": False,
                "timerActive": False,
                "timerRemaining": 0
            }
            for name in channel_names
        }

    def print_banner(self):
        print(f"\n{Colors.BOLD}{Colors.CYAN}{'='*65}{Colors.RESET}")
        print(f"{Colors.BOLD}{Colors.GREEN}   🚀 ESP32 DEVICE SIMULATOR - HOMELAB DASHBOARD 🚀{Colors.RESET}")
        print(f"{Colors.BOLD}{Colors.CYAN}{'='*65}{Colors.RESET}")
        print(f" • {Colors.BOLD}Server WebSocket URL:{Colors.RESET} {Colors.YELLOW}{self.server_url}{Colors.RESET}")
        print(f" • {Colors.BOLD}Device ID (Tên thiết bị):{Colors.RESET} {Colors.GREEN}{self.device_id}{Colors.RESET}")
        print(f" • {Colors.BOLD}Các kênh (Relays):{Colors.RESET} {', '.join(self.channel_names)}")
        print(f" • {Colors.BOLD}Chu kỳ Ping Heartbeat:{Colors.RESET} {self.ping_interval} giây")
        print(f"{Colors.CYAN}{'-'*65}{Colors.RESET}")
        print(f"{Colors.BOLD}Phím tắt điều khiển tại Terminal:{Colors.RESET}")
        for idx, name in enumerate(self.channel_names, 1):
            print(f"   [{Colors.BOLD}{idx}{Colors.RESET}]: Bấm nút vật lý đảo trạng thái kênh '{name}'")
        print(f"   [{Colors.BOLD}s{Colors.RESET}]: Xem bảng trạng thái chi tiết tất cả các kênh")
        print(f"   [{Colors.BOLD}p{Colors.RESET}]: Gửi ping ngay lập tức")
        print(f"   [{Colors.BOLD}q{Colors.RESET}]: Ngắt kết nối và thoát chương trình")
        print(f"{Colors.CYAN}{'='*65}{Colors.RESET}\n")

    def print_status_table(self):
        print(f"\n{Colors.BOLD}📋 BẢNG TRẠNG THÁI THIẾT BỊ [{self.device_id}]:{Colors.RESET}")
        print(f"{Colors.GRAY}{'-'*50}{Colors.RESET}")
        print(f" {'STT':<4} | {'Tên Kênh':<18} | {'Trạng Thái':<12} | {'Hẹn Giờ':<10}")
        print(f"{Colors.GRAY}{'-'*50}{Colors.RESET}")
        for idx, name in enumerate(self.channel_names, 1):
            info = self.channels[name]
            st = f"{Colors.GREEN}{Colors.BOLD}BẬT (ON){Colors.RESET}" if info["state"] else f"{Colors.RED}TẮT (OFF){Colors.RESET}"
            tm = f"{Colors.YELLOW}Đang hẹn{Colors.RESET}" if info.get("timerActive") else f"{Colors.GRAY}Không{Colors.RESET}"
            print(f" [{idx:<2}] | {name:<18} | {st:<21} | {tm}")
        print(f"{Colors.GRAY}{'-'*50}{Colors.RESET}\n")

    async def send_json(self, data: dict):
        if self.ws and self.ws.state == websockets.protocol.State.OPEN:
            await self.ws.send(json.dumps(data))
            return True
        return False

    async def send_registration(self):
        """Gửi bản tin đăng ký thiết bị lên Server"""
        reg_payload = {
            "type": "register",
            "deviceId": self.device_id,
            "channels": {
                name: {
                    "state": info["state"],
                    "timerActive": info.get("timerActive", False)
                }
                for name, info in self.channels.items()
            }
        }
        log_info(f"Đang gửi đăng ký thiết bị '{self.device_id}' lên Server...")
        await self.send_json(reg_payload)

    async def send_state_update(self, channel: str):
        """Gửi trạng thái mới nhất của kênh về Server (để sync dashboard)"""
        info = self.channels.get(channel, {})
        payload = {
            "type": "state_update",
            "deviceId": self.device_id,
            "channel": channel,
            "state": info.get("state", False),
            "timerActive": info.get("timerActive", False),
            "timerRemaining": info.get("timerRemaining", 0),
            "timerEndsAt": info.get("timerEndsAt", 0)
        }
        await self.send_json(payload)
        st_text = f"{Colors.GREEN}ON{Colors.RESET}" if info.get("state") else f"{Colors.RED}OFF{Colors.RESET}"
        log_action(f"Đã báo Server: Kênh '{channel}' -> {st_text}")

    async def handle_control(self, channel: str, target_state: bool):
        """Xử lý khi nhận được lệnh điều khiển bật/tắt từ Dashboard"""
        if channel not in self.channels:
            self.channels[channel] = {"state": False, "timerActive": False, "timerRemaining": 0}
            if channel not in self.channel_names:
                self.channel_names.append(channel)
            log_info(f"Tự động nhận diện kênh mới từ Dashboard: '{channel}'")

        old_state = self.channels[channel]["state"]
        self.channels[channel]["state"] = target_state

        st_old_str = f"{Colors.GREEN}ON{Colors.RESET}" if old_state else f"{Colors.RED}OFF{Colors.RESET}"
        st_new_str = f"{Colors.GREEN}{Colors.BOLD}BẬT (ON){Colors.RESET}" if target_state else f"{Colors.RED}{Colors.BOLD}TẮT (OFF){Colors.RESET}"
        
        print(f"\n{Colors.BOLD}{Colors.MAGENTA}⚡ [LỆNH ĐIỀU KHIỂN TỪ WEB DASHBOARD]{Colors.RESET}")
        print(f"   Kênh: {Colors.CYAN}{Colors.BOLD}{channel}{Colors.RESET}")
        print(f"   Trạng thái: {st_old_str} ➡️  {st_new_str}\n")

        # Gửi phản hồi xác nhận trạng thái về server
        await self.send_state_update(channel)

    async def handle_timer(self, channel: str, minutes: float):
        """Xử lý khi nhận được lệnh hẹn giờ từ Dashboard"""
        if channel not in self.channels:
            self.channels[channel] = {"state": False, "timerActive": False, "timerRemaining": 0}
            if channel not in self.channel_names:
                self.channel_names.append(channel)
            log_info(f"Tự động nhận diện kênh mới từ Dashboard: '{channel}'")

        print(f"\n{Colors.BOLD}{Colors.YELLOW}⏳ [LỆNH HẸN GIỜ TỪ WEB DASHBOARD]{Colors.RESET}")
        print(f"   Kênh: {Colors.CYAN}{Colors.BOLD}{channel}{Colors.RESET}")
        print(f"   Thời gian: {Colors.YELLOW}{minutes} phút{Colors.RESET}\n")

        # Nếu đang có timer chạy kênh này, hủy đi
        if channel in self.active_timers:
            self.active_timers[channel].cancel()

        ends_at = int(time.time() * 1000) + int(minutes * 60 * 1000)
        self.channels[channel]["timerActive"] = True
        self.channels[channel]["timerRemaining"] = int(minutes * 60)
        self.channels[channel]["timerEndsAt"] = ends_at

        # Tạo task đếm ngược
        async def run_countdown():
            total_seconds = int(minutes * 60)
            try:
                # Bật thiết bị lên nếu chưa bật
                if not self.channels[channel]["state"]:
                    self.channels[channel]["state"] = True
                    await self.send_state_update(channel)

                while total_seconds > 0:
                    await asyncio.sleep(1)
                    total_seconds -= 1
                    self.channels[channel]["timerRemaining"] = total_seconds

                # Khi hết giờ
                print(f"\n{Colors.BOLD}{Colors.YELLOW}⏰ [HẾT GIỜ HẸN]{Colors.RESET} Kênh '{channel}' hết thời gian {minutes} phút -> TỰ ĐỘNG TẮT!")
                self.channels[channel]["state"] = False
                self.channels[channel]["timerActive"] = False
                self.channels[channel]["timerRemaining"] = 0
                self.channels[channel]["timerEndsAt"] = 0
                await self.send_state_update(channel)
            except asyncio.CancelledError:
                self.channels[channel]["timerActive"] = False
                self.channels[channel]["timerRemaining"] = 0
                self.channels[channel]["timerEndsAt"] = 0
                log_info(f"Hẹn giờ cho kênh '{channel}' đã bị hủy.")

        task = asyncio.create_task(run_countdown())
        self.active_timers[channel] = task

    async def heartbeat_loop(self):
        """Gửi heartbeat ping định kỳ đến Server"""
        while self.running:
            try:
                await asyncio.sleep(self.ping_interval)
                if self.ws and self.ws.state == websockets.protocol.State.OPEN:
                    await self.ws.send(json.dumps({"type": "ping"}))
                    # log_info("Sent heartbeat ping")
            except asyncio.CancelledError:
                break
            except Exception as e:
                log_warn(f"Lỗi heartbeat: {e}")

    async def receive_loop(self):
        """Vòng lặp lắng nghe các bản tin từ Server gửi về"""
        try:
            async for message in self.ws:
                try:
                    data = json.loads(message)
                    msg_type = data.get("type")

                    if msg_type == "register_ack":
                        log_success(f"Server đã XÁC NHẬN đăng ký thiết bị '{data.get('deviceId')}'. Trạng thái trên Dashboard: {Colors.GREEN}{Colors.BOLD}ONLINE{Colors.RESET}")
                        self.print_status_table()

                    elif msg_type == "pong":
                        # Server phản hồi pong
                        pass

                    elif msg_type == "control":
                        ch = data.get("channel")
                        state = bool(data.get("state"))
                        await self.handle_control(ch, state)

                    elif msg_type == "timer":
                        ch = data.get("channel")
                        minutes = float(data.get("minutes", 1))
                        await self.handle_timer(ch, minutes)

                    elif msg_type == "cancel_timer":
                        ch = data.get("channel")
                        if ch in self.active_timers:
                            self.active_timers[ch].cancel()
                            del self.active_timers[ch]
                        if ch in self.channels:
                            self.channels[ch]["timerActive"] = False
                            self.channels[ch]["timerRemaining"] = 0
                            self.channels[ch]["timerEndsAt"] = 0
                        print(f"\n{Colors.BOLD}{Colors.YELLOW}🛑 [HỦY HẸN GIỜ TỪ SERVER]{Colors.RESET} Kênh '{ch}' đã hủy hẹn giờ đếm ngược.")

                    elif msg_type == "schedule_set":
                        ch = data.get("channel")
                        start = data.get("startTime")
                        end = data.get("endTime")
                        print(f"\n{Colors.BOLD}{Colors.GREEN}📅 [LỊCH TRÌNH TỪ SERVER]{Colors.RESET} Kênh '{ch}': BẬT lúc {Colors.BOLD}{start}{Colors.RESET} ➔ TẮT lúc {Colors.BOLD}{end}{Colors.RESET} hàng ngày.")

                    elif msg_type == "schedule_cancel":
                        ch = data.get("channel")
                        print(f"\n{Colors.BOLD}{Colors.YELLOW}❌ [HỦY LỊCH TRÌNH TỪ SERVER]{Colors.RESET} Kênh '{ch}' đã được hủy lịch trình.")

                    elif msg_type == "error":
                        log_error(f"Server trả về lỗi: {data.get('message')}")

                    else:
                        log_info(f"Tin nhắn khác từ Server: {data}")

                except json.JSONDecodeError:
                    log_warn(f"Không giải mã được JSON từ Server: {message}")
        except websockets.exceptions.ConnectionClosed:
            log_warn("Mất kết nối với WebSocket Server!")

    async def toggle_channel_manually(self, channel_idx: int):
        """Mô phỏng người dùng bấm nút vật lý trên thiết bị ESP32"""
        if 0 <= channel_idx < len(self.channel_names):
            channel = self.channel_names[channel_idx]
            curr_state = self.channels[channel]["state"]
            new_state = not curr_state
            self.channels[channel]["state"] = new_state
            st_text = f"{Colors.GREEN}{Colors.BOLD}BẬT (ON){Colors.RESET}" if new_state else f"{Colors.RED}{Colors.BOLD}TẮT (OFF){Colors.RESET}"
            print(f"\n{Colors.BOLD}{Colors.BLUE}🔘 [BẤM NÚT VẬT LÝ ESP32]{Colors.RESET} Đã chuyển kênh '{channel}' -> {st_text}")
            await self.send_state_update(channel)
        else:
            log_warn("Số thứ tự kênh không hợp lệ!")

    async def terminal_input_loop(self):
        """Đọc phím điều khiển từ bàn phím không chặn luồng async"""
        loop = asyncio.get_event_loop()
        while self.running:
            try:
                line = await loop.run_in_executor(None, sys.stdin.readline)
                if not line:
                    break
                cmd = line.strip().lower()

                if cmd == "q" or cmd == "quit" or cmd == "exit":
                    print("\n[Đang thoát thiết bị giả lập...]")
                    self.running = False
                    if self.ws:
                        await self.ws.close()
                    break
                elif cmd == "s" or cmd == "status":
                    self.print_status_table()
                elif cmd == "p" or cmd == "ping":
                    log_info("Gửi ping thủ công...")
                    await self.send_json({"type": "ping"})
                elif cmd == "h" or cmd == "help":
                    self.print_banner()
                elif cmd.isdigit():
                    idx = int(cmd) - 1
                    await self.toggle_channel_manually(idx)
                elif cmd == "":
                    continue
                else:
                    print(f"Lệnh không nhận dạng: '{cmd}'. Nhập 1..{len(self.channel_names)}, 's', hoặc 'q' để thoát.")
            except Exception as e:
                log_warn(f"Lỗi đọc console: {e}")
                break

    async def start(self):
        self.print_banner()

        # Khởi chạy luồng đọc bàn phím
        input_task = asyncio.create_task(self.terminal_input_loop())

        while self.running:
            try:
                log_info(f"Đang kết nối tới WebSocket Server: {self.server_url} ...")
                async with websockets.connect(
                    self.server_url,
                    ping_interval=None, # Tự quản lý ping
                    close_timeout=5
                ) as ws:
                    self.ws = ws
                    log_success(f"Kết nối WebSocket thành công! 🔌")

                    # Gửi đăng ký
                    await self.send_registration()

                    # Chạy song song Heartbeat và Receive
                    heartbeat_task = asyncio.create_task(self.heartbeat_loop())
                    receive_task = asyncio.create_task(self.receive_loop())

                    # Đợi cho đến khi mất kết nối hoặc thoát
                    done, pending = await asyncio.wait(
                        [receive_task, heartbeat_task],
                        return_when=asyncio.FIRST_COMPLETED
                    )
                    for task in pending:
                        task.cancel()

            except (ConnectionRefusedError, OSError) as e:
                log_error(f"Không thể kết nối tới Server ({e}). Thử lại sau 3 giây...")
                await asyncio.sleep(3)
            except websockets.exceptions.WebSocketException as e:
                log_error(f"Lỗi giao thức WebSocket: {e}. Thử lại sau 3 giây...")
                await asyncio.sleep(3)
            except asyncio.CancelledError:
                break
            except Exception as e:
                log_error(f"Lỗi ngoại lệ: {e}. Thử lại sau 3 giây...")
                await asyncio.sleep(3)

        input_task.cancel()
        log_info("Thiết bị giả lập đã dừng.")


def main():
    parser = argparse.ArgumentParser(
        description="ESP32 IoT Device WebSocket Simulator for HomeLabDashboard",
        formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument(
        "--url", "-u",
        default="ws://localhost:2022/ws/devices",
        help="WebSocket URL của server.\nVí dụ:\n  - ws://localhost:2022/ws/devices (Dev/Local)\n  - ws://100.124.89.115:2022/ws/devices (Production Server)"
    )
    parser.add_argument(
        "--id", "-i",
        default="AquariumPhuSuper",
        help="Device ID của thiết bị (Mặc định: AquariumPhuSuper)"
    )
    parser.add_argument(
        "--channels", "-c",
        default="Loc 1,Loc 2,Den,Cho an",
        help="Danh sách các kênh cách nhau bằng dấu phẩy (Mặc định: Loc 1,Loc 2,Den,Cho an)"
    )
    parser.add_argument(
        "--ping", "-p",
        type=int,
        default=15,
        help="Khoảng thời gian gửi ping heartbeat (giây, mặc định: 15)"
    )

    args = parser.parse_args()
    channels = [c.strip() for c in args.channels.split(",") if c.strip()]

    simulator = Esp32DeviceSimulator(
        server_url=args.url,
        device_id=args.id,
        channel_names=channels,
        ping_interval=args.ping
    )

    try:
        asyncio.run(simulator.start())
    except KeyboardInterrupt:
        print("\n[Đã nhận Ctrl+C] Đang ngắt kết nối...")
        sys.exit(0)


if __name__ == "__main__":
    main()
