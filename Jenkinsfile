pipeline {
    agent any

    environment {
        // CHANGE: your Docker Hub username / repository name
        IMAGE_NAME = 'YOUR_DOCKERHUB_USERNAME/my-apache2'
        // Jenkins credentials ID (Username with password / token)
        REGISTRY_CREDS = 'dockerhub-creds'
        CONTAINER_NAME = 'my-apache2-live'
        HOST_PORT = '8090'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    triggers {
        // SCM polling about every 2 minutes (no public URL needed)
        pollSCM('H/2 * * * *')
        // Instead of polling, use a GitHub webhook:
        // githubPush()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh 'git log -1 --pretty=format:"%h %an %s"'
            }
        }

        // Quality gate: a failing test stops the pipeline here
        stage('Test') {
            agent {
                docker {
                    image 'node:20-alpine'
                    reuseNode true
                    args '-e HOME=/tmp -e npm_config_cache=/tmp/.npm'
                }
            }
            steps {
                sh 'npm install --no-audit --no-fund'
                sh 'npm test'
            }
            post {
                always {
                    junit testResults: 'reports/junit.xml',
                          allowEmptyResults: false
                }
            }
        }

        stage('Build Image') {
            steps {
                sh '''
                    docker build -t $IMAGE_NAME:$BUILD_NUMBER \\
                                 -t $IMAGE_NAME:latest .
                    docker images $IMAGE_NAME
                '''
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([usernamePassword(
                        credentialsId: env.REGISTRY_CREDS,
                        usernameVariable: 'DH_USER',
                        passwordVariable: 'DH_PASS')]) {
                    sh '''
                        echo "$DH_PASS" | docker login -u "$DH_USER" \\
                                          --password-stdin
                        docker push $IMAGE_NAME:$BUILD_NUMBER
                        docker push $IMAGE_NAME:latest
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                sh '''
                    docker rm -f $CONTAINER_NAME || true
                    docker run -d --name $CONTAINER_NAME \\
                        -p $HOST_PORT:80 --restart unless-stopped \\
                        $IMAGE_NAME:latest
                    sleep 3
                    curl -fsS http://localhost:$HOST_PORT | head -n 5
                    docker ps --filter name=$CONTAINER_NAME
                '''
            }
        }
    }

    post {
        success {
            echo "Deployed build #${env.BUILD_NUMBER} on port ${env.HOST_PORT}"
        }
        failure {
            echo 'Pipeline failed: nothing after the failing stage ran.'
        }
        always {
            sh 'docker logout || true'
        }
    }
}
