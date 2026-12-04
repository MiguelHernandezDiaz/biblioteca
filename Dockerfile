FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /code

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ./app /code/app
COPY ./tests /code/tests
COPY ./scripts/start.sh /code/scripts/start.sh

RUN chmod +x /code/scripts/start.sh

EXPOSE 8000

CMD ["/code/scripts/start.sh"]
