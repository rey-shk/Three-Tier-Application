pipeline {
    agent any
    environment {
        // ---- ECR -----------------------------------------------------------------
        AWS_ACCOUNT   = "012088228061"
        AWS_REGION    = "us-east-1"
        REG_FRONTEND  = "${AWS_ACCOUNT}.dkr.ecr.${AWS_REGION}.amazonaws.com/expense-tracker-frontend"
        REG_BACKEND   = "${AWS_ACCOUNT}.dkr.ecr.${AWS_REGION}.amazonaws.com/expense-tracker-backend"
        // Use the build number as a simple tag (or git SHA if you prefer)
        IMAGE_TAG     = "${env.BUILD_NUMBER}"
    }
    stages {
        stage('Checkout') {
            steps {
                git url: 'https://github.com/rey-shk/Three-Tier-Application.git',
                    credentialsId: 'git-ssh',
                    branch: 'main'
            }
        }

        // -------------------- FRONTEND -------------------------------------------
        stage('Build Frontend') {
            steps {
                dir('frontend') {
                    sh 'npm ci'                // install deps
                    sh 'npm run build'          // create static assets
                    sh "docker build -t ${REG_FRONTEND}:${IMAGE_TAG} ."
                }
            }
        }

        // -------------------- BACKEND --------------------------------------------
        
stage('Build Backend') {
    steps {
        dir('backend') {
            // Install all backend dependencies and run tests
            sh '''
                docker run --rm \
                  -v "$PWD":/app \
                  -w /app \
                  python:3.11-alpine \
                  sh -c "pip install --no-cache-dir -r requirements.txt && pytest -q"
            '''

            // Build backend Docker image
            sh "docker build -t ${REG_BACKEND}:${IMAGE_TAG} ."
        }
    }
}


        // -------------------- PUSH IMAGES -----------------------------------------
        stage('Push Images to ECR') {
            steps {
                // Login to ECR (the AWS CLI must be installed on the Jenkins host)
                sh """
                aws ecr get-login-password --region ${AWS_REGION} |
                  docker login --username AWS --password-stdin ${AWS_ACCOUNT}.dkr.ecr.${AWS_REGION}.amazonaws.com
                """
                sh "docker push ${REG_FRONTEND}:${IMAGE_TAG}"
                sh "docker push ${REG_BACKEND}:${IMAGE_TAG}"
            }
        }

        // -------------------- UPDATE MANIFESTS ------------------------------------
       stage('Update K8s Manifests') {
    steps {
        sh '''
            sed -i "s|image: .*frontend:.*|image: 012088228061.dkr.ecr.us-east-1.amazonaws.com/expense-tracker-frontend:${BUILD_NUMBER}|g" k8s/frontend-deployment.yaml

            sed -i "s|image: .*backend:.*|image: 012088228061.dkr.ecr.us-east-1.amazonaws.com/expense-tracker-backend:${BUILD_NUMBER}|g" k8s/backend-deployment.yaml
        '''

        withCredentials([usernamePassword(
            credentialsId: 'git-ssh',
            usernameVariable: 'GIT_USERNAME',
            passwordVariable: 'GIT_PASSWORD'
        )]) {
            sh '''
                git config user.email "rey.shk@gmail.com"
                git config user.name "Jenkins CI"

                git add k8s/frontend-deployment.yaml k8s/backend-deployment.yaml

                if ! git diff --cached --quiet; then
                    git commit -m "CI: bump images to ${BUILD_NUMBER}"
                fi

                git push https://${GIT_USERNAME}:${GIT_PASSWORD}@github.com/rey-shk/Three-Tier-Application.git HEAD:main
            '''
        }
    }
}

        // -------------------- OPTIONAL: DIRECT ARGO CD SYNC ------------------------
       stage('Trigger ArgoCD Sync') {
    steps {

        // Install ArgoCD CLI in Jenkins home directory
        sh '''
            mkdir -p $HOME/bin

            if ! command -v argocd >/dev/null 2>&1; then
                curl -fsSL \
                  -o $HOME/bin/argocd \
                  https://github.com/argoproj/argo-cd/releases/download/v2.11.0/argocd-linux-amd64

                chmod +x $HOME/bin/argocd
            fi

            export PATH=$HOME/bin:$PATH

            argocd version --client
        '''

        // Retrieve ArgoCD server hostname
        script {
            env.ARGOCD_HOST = sh(
                script: "kubectl -n argocd get svc argocd-server -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'",
                returnStdout: true
            ).trim()

            if (!env.ARGOCD_HOST) {
                error("ArgoCD LoadBalancer hostname not found!")
            }
        }

        // Login and synchronize application
        withCredentials([
            string(credentialsId: 'argocd-pwd', variable: 'ARGO_PWD')
        ]) {
            sh '''
                export PATH=$HOME/bin:$PATH

                argocd login "$ARGOCD_HOST" \
                    --username admin \
                    --password "$ARGO_PWD" \
                    --insecure

                argocd app sync expense-tracker
            '''
        }
    }
}
    }

    post {
        always {
            script {
                echo "Cleaning up local Docker images to conserve disk space..."
                sh """
                    docker rmi ${REG_BACKEND}:${IMAGE_TAG} || true
                    docker rmi ${REG_FRONTEND}:${IMAGE_TAG} || true
                """
            }
        }
        success {
            echo "Pipeline completed successfully! Application is live on Kubernetes."
        }
        failure {
            echo "Pipeline failed! Inspect console output for detailed logs."
        }
    }
}