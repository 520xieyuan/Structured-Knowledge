FROM docker.m.daocloud.io/python:3.11-slim

WORKDIR /app

COPY requirements.txt .
# Use Tsinghua mirror for better connectivity in China
RUN pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple && \
    pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
