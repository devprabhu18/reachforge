# RabbitMQ is configured entirely via environment variables in docker-compose.yml:
#   RABBITMQ_DEFAULT_USER, RABBITMQ_DEFAULT_PASS, RABBITMQ_DEFAULT_VHOST
#
# Management UI: http://localhost:15672
# AMQP:         amqp://reachforge:reachforge_pass@localhost:5672/reachforge
#
# No additional definitions file is required for Milestone 1.
# Exchange and queue declarations will be added when RabbitMQ integration
# is implemented in a later milestone.
