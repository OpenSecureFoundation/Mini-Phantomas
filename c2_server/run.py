import logging
import threading

from .api import app
from .database import init_db
from .services import start_monitor_thread


def configure_logging() -> None:
    log = logging.getLogger('werkzeug')
    log.setLevel(logging.ERROR)


def main() -> None:
    init_db()
    configure_logging()
    start_monitor_thread()
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)


if __name__ == '__main__':
    main()
