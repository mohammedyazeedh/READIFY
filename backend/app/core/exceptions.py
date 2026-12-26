class ServiceError(Exception):
    """Domain exception carrying an HTTP status code and detail message."""

    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)
