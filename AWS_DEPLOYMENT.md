# Week 1: AWS Deployment Guide

Deploy the containerized task app to AWS: EC2 + RDS + ALB.

---

## Architecture

```
┌──────────────────────────────────────────────┐
│            AWS us-east-1                     │
├──────────────────────────────────────────────┤
│                                               │
│  ┌─────────────────────────────────────────┐ │
│  │   Application Load Balancer (ALB)       │ │
│  │   (Port 80 → EC2 Instance)              │ │
│  └────────────────────┬────────────────────┘ │
│                       │                       │
│  ┌────────────────────▼──────────────────┐   │
│  │   EC2 Instance (t3.medium)            │   │
│  │   Port 8000 (FastAPI + Nginx)         │   │
│  │   - Docker Engine                     │   │
│  │   - Task app container                │   │
│  │   - CloudWatch Agent                  │   │
│  └────────────────────┬───────────────────┘   │
│                       │                       │
│  ┌────────────────────▼──────────────────┐   │
│  │   RDS PostgreSQL (db.t3.micro)        │   │
│  │   (Multi-AZ: Primary + Standby)       │   │
│  └───────────────────────────────────────┘   │
│                                               │
└──────────────────────────────────────────────┘
```

---

## Prerequisites

- AWS CLI configured with credentials
- IAM permissions for EC2, RDS, ALB, CloudWatch, ECR
- A key pair in us-east-1 region

```bash
# Check AWS CLI
aws sts get-caller-identity

# List existing key pairs
aws ec2 describe-key-pairs --region us-east-1
```

---

## Step 1: Create RDS PostgreSQL Database

### Create Parameter Group (optional, for customization)
```bash
aws rds create-db-parameter-group \
  --db-parameter-group-name task-app-params \
  --db-parameter-group-family postgres14 \
  --description "Task app parameters" \
  --region us-east-1
```

### Create RDS Instance
```bash
aws rds create-db-instance \
  --db-instance-identifier task-app-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --engine-version 14.7 \
  --master-username dbadmin \
  --master-user-password YourSecurePassword123! \
  --allocated-storage 20 \
  --storage-type gp3 \
  --multi-az \
  --backup-retention-period 7 \
  --db-parameter-group-name task-app-params \
  --publicly-accessible false \
  --enable-cloudwatch-logs-exports postgresql \
  --region us-east-1
```

### Wait for RDS to be ready
```bash
# Check status (takes ~5-10 minutes)
aws rds describe-db-instances \
  --db-instance-identifier task-app-db \
  --query 'DBInstances[0].[DBInstanceStatus, Engine]' \
  --region us-east-1

# Loop until status is "available"
while true; do
  STATUS=$(aws rds describe-db-instances \
    --db-instance-identifier task-app-db \
    --query 'DBInstances[0].DBInstanceStatus' \
    --output text \
    --region us-east-1)
  echo "Status: $STATUS"
  [ "$STATUS" = "available" ] && break
  sleep 30
done
```

### Get RDS Endpoint
```bash
RDS_ENDPOINT=$(aws rds describe-db-instances \
  --db-instance-identifier task-app-db \
  --query 'DBInstances[0].Endpoint.Address' \
  --output text \
  --region us-east-1)

echo "RDS Endpoint: $RDS_ENDPOINT"
```

---

## Step 2: Create VPC Security Groups

### Create Security Group for EC2
```bash
# Get default VPC
VPC_ID=$(aws ec2 describe-vpcs \
  --filters Name=isDefault,Values=true \
  --query 'Vpcs[0].VpcId' \
  --output text \
  --region us-east-1)

# Create SG for EC2
SG_EC2=$(aws ec2 create-security-group \
  --group-name task-app-ec2-sg \
  --description "Security group for task app EC2" \
  --vpc-id $VPC_ID \
  --region us-east-1 \
  --query 'GroupId' \
  --output text)

echo "EC2 Security Group: $SG_EC2"

# Allow HTTP (from ALB)
aws ec2 authorize-security-group-ingress \
  --group-id $SG_EC2 \
  --protocol tcp \
  --port 8000 \
  --cidr 0.0.0.0/0 \
  --region us-east-1

# Allow SSH (for debugging)
aws ec2 authorize-security-group-ingress \
  --group-id $SG_EC2 \
  --protocol tcp \
  --port 22 \
  --cidr 0.0.0.0/0 \
  --region us-east-1
```

### Create Security Group for RDS
```bash
SG_RDS=$(aws ec2 create-security-group \
  --group-name task-app-rds-sg \
  --description "Security group for task app RDS" \
  --vpc-id $VPC_ID \
  --region us-east-1 \
  --query 'GroupId' \
  --output text)

echo "RDS Security Group: $SG_RDS"

# Allow PostgreSQL from EC2
aws ec2 authorize-security-group-ingress \
  --group-id $SG_RDS \
  --protocol tcp \
  --port 5432 \
  --source-security-group-id $SG_EC2 \
  --region us-east-1
```

### Modify RDS to use new security group
```bash
aws rds modify-db-instance \
  --db-instance-identifier task-app-db \
  --vpc-security-group-ids $SG_RDS \
  --apply-immediately \
  --region us-east-1
```

---

## Step 3: Create EC2 Instance

### Create EC2 Instance
```bash
# Get latest Amazon Linux 2 AMI
AMI_ID=$(aws ec2 describe-images \
  --owners amazon \
  --filters Name=name,Values=amzn2-ami-hvm-*-x86_64-gp2 \
  --query 'Images | sort_by(@, &CreationDate) | [-1].ImageId' \
  --output text \
  --region us-east-1)

echo "Using AMI: $AMI_ID"

# Create EC2 instance
INSTANCE_ID=$(aws ec2 run-instances \
  --image-id $AMI_ID \
  --instance-type t3.medium \
  --key-name your-key-pair \
  --security-group-ids $SG_EC2 \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=task-app-server}]' \
  --iam-instance-profile Name=EC2CloudWatchRole \
  --user-data file://user-data.sh \
  --region us-east-1 \
  --query 'Instances[0].InstanceId' \
  --output text)

echo "Instance ID: $INSTANCE_ID"
```

### Create user-data.sh Script
Save this as `user-data.sh`:

```bash
#!/bin/bash
# Update system
yum update -y

# Install Docker
amazon-linux-extras install docker -y
systemctl start docker
systemctl enable docker
usermod -aG docker ec2-user

# Install Docker Compose
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Install CloudWatch Agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/amazon_linux/amd64/latest/amazon-cloudwatch-agent.rpm
rpm -U ./amazon-cloudwatch-agent.rpm

# Create app directory
mkdir -p /opt/task-app
cd /opt/task-app

# Clone repository (or copy docker-compose.yml, Dockerfile, etc.)
# For now, create docker-compose.yml with environment
cat > docker-compose.yml << 'EOF'
version: '3.8'
services:
  api:
    image: your-account.dkr.ecr.us-east-1.amazonaws.com/task-app:latest
    environment:
      DB_HOST: PLACEHOLDER_RDS_ENDPOINT
      DB_PORT: 5432
      DB_USER: dbadmin
      DB_PASSWORD: YourSecurePassword123!
      DB_NAME: taskdb
      JWT_SECRET: your-secret-key
    ports:
      - "8000:8000"
    restart: always
EOF

# Start application
# docker-compose up -d (requires image to be pushed to ECR first)

# Log everything to CloudWatch
echo "User data completed" >> /var/log/user-data.log
```

### Wait for EC2 to be ready
```bash
aws ec2 wait instance-running --instance-ids $INSTANCE_ID --region us-east-1

# Get public IP
EC2_PUBLIC_IP=$(aws ec2 describe-instances \
  --instance-ids $INSTANCE_ID \
  --query 'Reservations[0].Instances[0].PublicIpAddress' \
  --output text \
  --region us-east-1)

echo "EC2 Public IP: $EC2_PUBLIC_IP"
```

---

## Step 4: Push Docker Image to ECR

### Create ECR Repository
```bash
aws ecr create-repository \
  --repository-name task-app \
  --region us-east-1
```

### Get ECR credentials and push image
```bash
# Get login token
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  $(aws sts get-caller-identity --query Account --output text).dkr.ecr.us-east-1.amazonaws.com

# Build image
docker build -t task-app:latest .

# Tag for ECR
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
docker tag task-app:latest \
  $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/task-app:latest

# Push to ECR
docker push \
  $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/task-app:latest
```

---

## Step 5: Deploy to EC2

### SSH into EC2
```bash
# Replace with your key pair and IP
ssh -i /path/to/key.pem ec2-user@$EC2_PUBLIC_IP
```

### On EC2, pull and run container
```bash
cd /opt/task-app

# Login to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Pull image
docker pull \
  $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/task-app:latest

# Update docker-compose.yml with actual RDS endpoint
sed -i "s/PLACEHOLDER_RDS_ENDPOINT/$RDS_ENDPOINT/g" docker-compose.yml

# Start services
docker-compose up -d

# Check logs
docker-compose logs -f
```

---

## Step 6: Create Application Load Balancer (ALB)

### Create Target Group
```bash
TG_ARN=$(aws elbv2 create-target-group \
  --name task-app-tg \
  --protocol HTTP \
  --port 8000 \
  --vpc-id $VPC_ID \
  --health-check-enabled \
  --health-check-path /health \
  --health-check-interval-seconds 30 \
  --health-check-timeout-seconds 5 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --region us-east-1 \
  --query 'TargetGroups[0].TargetGroupArn' \
  --output text)

echo "Target Group ARN: $TG_ARN"
```

### Register Target
```bash
aws elbv2 register-targets \
  --target-group-arn $TG_ARN \
  --targets Id=$INSTANCE_ID \
  --region us-east-1
```

### Create ALB
```bash
ALB_ARN=$(aws elbv2 create-load-balancer \
  --name task-app-alb \
  --subnets subnet-xxx subnet-yyy \
  --security-groups $SG_EC2 \
  --scheme internet-facing \
  --type application \
  --region us-east-1 \
  --query 'LoadBalancers[0].LoadBalancerArn' \
  --output text)

echo "ALB ARN: $ALB_ARN"

# Get ALB DNS name
ALB_DNS=$(aws elbv2 describe-load-balancers \
  --load-balancer-arns $ALB_ARN \
  --region us-east-1 \
  --query 'LoadBalancers[0].DNSName' \
  --output text)

echo "ALB DNS: http://$ALB_DNS"
```

### Create Listener
```bash
aws elbv2 create-listener \
  --load-balancer-arn $ALB_ARN \
  --protocol HTTP \
  --port 80 \
  --default-actions Type=forward,TargetGroupArn=$TG_ARN \
  --region us-east-1
```

---

## Step 7: Set Up CloudWatch Monitoring

### View Container Logs
```bash
aws logs describe-log-groups --region us-east-1

# Tail logs
aws logs tail /aws/ecs/task-app --follow --region us-east-1
```

### Create Metrics Dashboard
```bash
# EC2 CPU
aws cloudwatch get-metric-statistics \
  --namespace AWS/EC2 \
  --metric-name CPUUtilization \
  --dimensions Name=InstanceId,Value=$INSTANCE_ID \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Average \
  --region us-east-1
```

---

## Step 8: Test Deployment

### Health Check
```bash
curl http://$ALB_DNS/health
```

### Create Account
```bash
curl -X POST http://$ALB_DNS/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "testpass123"
  }'
```

### Login
```bash
curl -X POST http://$ALB_DNS/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'
```

---

## Cleanup (When Done Testing)

```bash
# Delete ALB
aws elbv2 delete-load-balancer --load-balancer-arn $ALB_ARN --region us-east-1

# Delete Target Group
aws elbv2 delete-target-group --target-group-arn $TG_ARN --region us-east-1

# Terminate EC2
aws ec2 terminate-instances --instance-ids $INSTANCE_ID --region us-east-1

# Delete RDS
aws rds delete-db-instance \
  --db-instance-identifier task-app-db \
  --skip-final-snapshot \
  --region us-east-1

# Delete Security Groups
aws ec2 delete-security-group --group-id $SG_EC2 --region us-east-1
aws ec2 delete-security-group --group-id $SG_RDS --region us-east-1
```

---

## Week 1 Completion Checklist

- [ ] RDS database running and accessible
- [ ] EC2 instance deployed with Docker
- [ ] Container running and app accessible via ALB
- [ ] Health check endpoint responding
- [ ] Can register and login through ALB
- [ ] CloudWatch logs visible
- [ ] Cost tracking enabled (Cost Explorer)
- [ ] Document baseline cost

**Next Week:** Multi-AZ failover testing, Auto Scaling groups, more services
